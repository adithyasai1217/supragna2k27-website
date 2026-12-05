"""Blender refinement of the supplied sculpt: explicit anatomical paint, fitted eyes,
web geometry budget, and editable source. No image projection or replacement jaw.
"""
import bpy,os,math,sys,argparse,hashlib,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
parser=argparse.ArgumentParser();parser.add_argument('--source',default='E:/Adithya/supragna/Crimson Dragon 3D Model(hair).glb');args=parser.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(args.source))
bpy.context.scene['Source SHA256']=hashlib.sha256(open(args.source,'rb').read()).hexdigest()
mesh=next(o for o in bpy.context.scene.objects if o.type=='MESH');bpy.context.view_layer.objects.active=mesh
bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
mesh.name='Crimson_Refined_Sculpt'
original=sum(len(f.vertices)-2 for f in mesh.data.polygons)
if original>500000:
 dec=mesh.modifiers.new('Web surface budget','DECIMATE');dec.ratio=500000/original;dec.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=dec.name)
mesh.data.validate(clean_customdata=False)
for face in mesh.data.polygons:face.use_smooth=True
raw=np.empty(len(mesh.data.vertices)*3,np.float32);mesh.data.vertices.foreach_get('co',raw);p=raw.reshape((-1,3));x,y,z=p.T

def polygon(points):
 inside=np.zeros(len(p),bool);a=points[-1]
 for b in points:
  inside^=((a[1]>z)!=(b[1]>z))&(x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1]+1e-20)+a[0]);a=b
 return inside

def line(points):
 best=np.full(len(p),100.,np.float32);progress=np.zeros(len(p),np.float32)
 for i,(a,b) in enumerate(zip(points,points[1:])):
  a=np.array(a);d=np.array(b)-a;t=np.clip(((x-a[0])*d[0]+(z-a[1])*d[1])/(d@d),0,1)
  distance=(x-a[0]-t*d[0])**2+(z-a[1]-t*d[1])**2;take=distance<best;best[take]=distance[take];progress[take]=(i+t[take])/(len(points)-1)
 return np.sqrt(best),progress

def srgb(c):
 a=np.array(c);return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
red=srgb((.68,.035,.065));cream=srgb((.96,.84,.63));gold=srgb((.89,.61,.23));dark=srgb((.12,.006,.012))
normals=np.empty(len(p)*3,np.float32);mesh.data.vertices.foreach_get('normal',normals);normals=normals.reshape((-1,3))
colour=np.tile(red,(len(p),1));label=np.zeros(len(p),np.int32)
# Paint the actual ventral plate chain, excluding the limbs in depth.
belly=[(-.47,.16),(-.58,.15),(-.65,.10),(-.68,.03),(-.68,-.05),(-.62,-.14),(-.51,-.205),(-.36,-.265),(-.20,-.25),(-.08,-.18),(.00,-.045),(.10,.015),(.18,-.015),(.26,-.10),(.35,-.145),(.45,-.095),(.53,-.057),(.62,-.10),(.71,-.17),(.80,-.205),(.88,-.17),(.91,-.08)]
d,u=line(belly);width=np.where(x<.30,.027,np.where(x<.60,.017,.011));width=np.where(x<-.42,.026,np.where(x<.30,.014,.009))
mask=(d<width)&(abs(y)<.075)
colour[mask]=gold;label[mask]=1
# Swept mane: preserve the sculpted locks and assign colour along their flow.
mane=polygon([(-.44,.26),(-.52,.34),(-.72,.45),(-.94,.36),(-.97,.20),(-.89,-.05),(-.72,-.10),(-.70,.12),(-.55,.16),(-.44,.18)])
mane &= ((z>.15)|(x<-.83))
ends=[(-.94,.31),(-.82,.44),(-.91,.23),(-.94,.12),(-.89,.05),(-.78,-.07),(-.72,-.10)]
nearest=np.full(len(p),100.);lock=np.zeros(len(p),int);flow=np.zeros(len(p))
for i,end in enumerate(ends):
 d,t=line([(-.45,.235),(-.62,.245+(end[1]-.20)*.5),(end[0]+.07,end[1]+.015),end]);take=d<nearest;nearest[take]=d[take];lock[take]=i;flow[take]=t[take]
cream_mane=mane&~np.isin(lock,[1,3,6]);colour[cream_mane]=cream*(.65+.35*flow[cream_mane,None]);label[cream_mane]=2
# The lower beard is cream, while the existing jaw and gum contours remain intact.
beard=polygon([(-.53,.15),(-.43,.15),(-.34,.11),(-.35,.045),(-.43,.055),(-.53,.10)])
colour[beard]=cream;label[beard]=2
# Curled plume: keep the crescent silhouette, alternate red and cream locks.
fan=polygon([(.48,.10),(.46,.20),(.63,.30),(.80,.32),(.95,.23),(.98,.08),(.91,-.06),(.84,-.10),(.81,.01),(.69,.09),(.59,.10)])
colour[fan]=cream;label[fan]=2
# Gold accents stay confined to the horns, crest tips, tooth rows and claws.
for points,radius in [([(-.52,.30),(-.59,.34),(-.67,.38),(-.70,.44)],.025),([(-.48,.31),(-.53,.35),(-.60,.40),(-.65,.44)],.023)]:
 d,t=line(points);m=d<radius*(1-.45*t);colour[m]=gold;label[m]=1
crest=[(-.60,-.045),(-.44,-.08),(-.31,-.075),(-.22,.065),(-.12,.16),(-.02,.205),(.11,.17),(.21,.085),(.31,-.025),(.43,.045),(.54,.075),(.64,.025),(.72,-.09)]
# The reference's sculpted dorsal crests remain crimson, with gold ventral plates.
claws=((z<-.401)&(x<-.42))|((z<-.367)&(x>-.10)&(x<.36))|((x<-.75)&(z<-.313))
colour[claws]=gold;label[claws]=1
for points in [[(-.405,.185),(-.345,.172),(-.292,.165)],[(-.43,.135),(-.39,.12),(-.35,.12)]]:
 d,t=line(points);m=(d<.007);colour[m]=srgb((.97,.83,.53));label[m]=1
# The existing slender whisker is gold rather than painted-on cream.
d,t=line([(-.29,.205),(-.25,.235),(-.28,.275),(-.36,.285),(-.39,.33),(-.36,.367),(-.30,.36),(-.28,.33)])
m=(d<.006)&(z>.205);colour[m]=gold;label[m]=1
# Restrained tonal variation follows relief rather than projecting a flat image.
variation=.97+.03*np.sin(x*220)*np.sin(z*180);colour*=variation[:,None]
attr=mesh.data.color_attributes.new(name='AnatomicalPaint',type='FLOAT_COLOR',domain='POINT');attr.data.foreach_set('color',np.column_stack((colour,np.ones(len(p)))).ravel())
mesh.data.materials.clear()
for name,metal,rough in [('Crimson_Sculpted_Scales',.06,.46),('Warm_Gold_Detail',.55,.30),('Ivory_Flowing_Mane',.02,.55)]:
 mat=bpy.data.materials.new(name);mat.use_nodes=True;nodes=mat.node_tree.nodes;bsdf=nodes.get('Principled BSDF');bsdf.inputs['Metallic'].default_value=metal;bsdf.inputs['Roughness'].default_value=rough
 col=nodes.new('ShaderNodeVertexColor');col.layer_name='AnatomicalPaint';mat.node_tree.links.new(col.outputs['Color'],bsdf.inputs['Base Color']);mesh.data.materials.append(mat)
for f in mesh.data.polygons:f.material_index=int(np.bincount(label[list(f.vertices)],minlength=3).argmax())
# Fit exactly two eyes to the sculpted sockets, preserving brows and eyelids.
geo=BVHTree.FromObject(mesh,bpy.context.evaluated_depsgraph_get())
def material(name,c,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*srgb(c),1);b.inputs['Roughness'].default_value=rough;return m
amber=material('Natural_Amber_Iris',(.86,.50,.10),.24);pupil=material('Natural_Vertical_Pupil',(.018,.008,.004),.27)
for sign in [-1,1]:
 hit,normal,_,_=geo.ray_cast(Vector((-.425,sign*.4,.247)),Vector((0,-sign,0)))
 if hit is None:continue
 for name,offset,scale,mat in [('Iris',.0015,(.009,.003,.0048),amber),('Pupil',.0040,(.0013,.001,.0036),pupil)]:
  bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=hit+Vector((0,sign*offset,0)));o=bpy.context.object;o.name=f'{name}_{"L" if sign<0 else "R"}';o.scale=scale;o.data.materials.append(mat)
  bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
  for f in o.data.polygons:f.use_smooth=True
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
 if o.type=='MESH':o.select_set(True)
bpy.context.view_layer.objects.active=mesh
bpy.ops.export_scene.gltf(filepath=os.path.abspath('tmp/crimson-refined-raw.glb'),export_format='GLB',use_selection=True,export_yup=True)
s=bpy.context.scene;s.render.engine='BLENDER_EEVEE';s.world=bpy.data.worlds.new('Neutral Review Studio');s.world.use_nodes=True;s.world.node_tree.nodes['Background'].inputs[0].default_value=(.035,.035,.035,1)
for position,power in [((2,-2,3),200),((-2,-1,1),130),((0,2,2),160)]:
 bpy.ops.object.light_add(type='AREA',location=Vector(position)*1.905);light=bpy.context.object;light.data.energy=power*1.905**2;light.data.size=3.81;light.rotation_euler=(-light.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add();cam=bpy.context.object;s.camera=cam;cam.data.type='ORTHO';center=Vector((0,0,0));cam.data.ortho_scale=2.12;s.render.resolution_x=1400;s.render.resolution_y=950
for name,direction in [('side',(0,-2,.02)),('front',(2,-.03,.05)),('three-quarter',(1.6,-1.7,.6))]:
 cam.location=center+Vector(direction)*2;cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();s.render.filepath=os.path.abspath('tmp/crimson-refined-'+name+'.png');bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/crimson-refined.blend'))
print('REFINED MODEL COMPLETE',len(mesh.data.polygons),'triangles',flush=True)
