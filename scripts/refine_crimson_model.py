"""Blender refinement of the supplied sculpt: explicit anatomical paint, fitted eyes,
web geometry budget, and editable source. No image projection or replacement jaw.
"""
import bpy,bmesh,os,math,sys,argparse,hashlib,numpy as np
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
# Remove the central upright nose loop before fitting a bilateral whisker pair.
# The head/horn silhouettes lie behind this narrow X/Z corridor.
def seal_muzzle(bm):
 boundary={e for e in bm.edges if e.is_boundary}
 selected={e for e in boundary if any(-.34<v.co.x<-.10 and .15<v.co.z<.25 for v in e.verts)};pending=list(selected)
 while pending:
  edge=pending.pop()
  for vertex in edge.verts:
   for other in vertex.link_edges:
    if other in boundary and other not in selected:selected.add(other);pending.append(other)
 if selected:bmesh.ops.holes_fill(bm,edges=list(selected),sides=0)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))

bm=bmesh.new();bm.from_mesh(mesh.data)
allowed={v for v in bm.verts if -.42<v.co.x<-.10 and (v.co.z>.218 or (v.co.x>-.275 and v.co.z>.17))}
seeds=[v for v in allowed if v.co.x>-.30 and v.co.z>.30]
assert seeds,'Central whisker tip not found'
cut=set(seeds);pending=list(seeds)
while pending:
 vertex=pending.pop()
 for edge in vertex.link_edges:
  other=edge.other_vert(vertex)
  if other in allowed and other not in cut:cut.add(other);pending.append(other)
print('CENTRAL WHISKER REMOVAL',len(cut),'vertices',flush=True)
assert len(cut)<5000,'Whisker selection must not enter the skull'
bmesh.ops.delete(bm,geom=list(cut),context='VERTS')
seal_muzzle(bm)
bm.to_mesh(mesh.data);bm.free();mesh.data.update()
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
# Warm gold dorsal spines, with copper/red transitions at their roots.
crest_root=[(-.62,-.080),(-.50,-.115),(-.36,-.110),(-.26,-.015),(-.15,.095),(-.02,.140),(.10,.100),(.22,.005),(.31,-.080),(.43,-.010),(.54,.020),(.65,-.065),(.76,-.150)]
root=np.interp(x,[q[0] for q in crest_root],[q[1] for q in crest_root]);tip=np.interp(x,[q[0] for q in crest],[q[1] for q in crest])+.100
dorsal=(x>-.62)&(x<.76)&(abs(y)<.100)&(z>root)&(z<tip)
blend=np.clip((z-root)/.035,0,1);blend=.55+.45*blend*blend*(3-2*blend)
colour[dorsal]=red*(1-blend[dorsal,None])+gold*blend[dorsal,None];label[dorsal]=1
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
sys.path.insert(0,os.path.abspath('scripts'))
from clean_crimson_palette import clean_palette
clean_palette(mesh)
# Fit exactly two eyes to the sculpted sockets, preserving brows and eyelids.
geo=BVHTree.FromObject(mesh,bpy.context.evaluated_depsgraph_get())
def material(name,c,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*srgb(c),1);b.inputs['Roughness'].default_value=rough;return m
def fit_eyes(mesh):
 geo=BVHTree.FromPolygons([v.co for v in mesh.data.vertices],[list(f.vertices) for f in mesh.data.polygons])
 for o in list(bpy.context.scene.objects):
  if o.name.startswith(('Iris_','Pupil_')):bpy.data.objects.remove(o,do_unlink=True)
 # Amber lenses sit on the socket normal instead of floating along world Y.
 amber=material('Natural_Amber_Iris',(.46,.25,.07),.34);pupil=material('Natural_Vertical_Pupil',(.012,.008,.005),.31)
 amber.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.03
 for sign in [-1,1]:
  hit,normal,_,_=geo.ray_cast(Vector((-.425,sign*.4,.244)),Vector((0,-sign,0)))
  assert hit is not None,'Eye socket not found'
  horizontal=Vector((1,0,0));horizontal=(horizontal-normal*horizontal.dot(normal)).normalized();vertical=normal.cross(horizontal).normalized()
  if vertical.z<0:vertical=-vertical
  side='L' if sign<0 else 'R';base=hit+Vector((0,sign*.010,-.007))
  for name,rx,rz,depth,offset,mat in [('Iris',.0210,.0105,.0055,0,amber),('Pupil',.0021,.0074,0,0,pupil)]:
   verts=[];faces=[];rings=8;segments=32
   for ring in range(rings+1):
    r=ring/rings
    for k in range(segments):
     a=k*2*math.pi/segments;h=math.cos(a)*r;v=math.sin(a)*r*abs(math.sin(a))**.25
     height=offset+depth*(1-r*r) if name=='Iris' else .0055*(1-(rx*h/.0210)**2-(rz*v/.0105)**2)+.00010
     point=base+horizontal*(rx*h)+vertical*(rz*v)+normal*height
     verts.append(tuple(point))
   for ring in range(rings):
    for k in range(segments):
     a=ring*segments+k;b=ring*segments+(k+1)%segments;faces.append((a,b,b+segments,a+segments))
   data=bpy.data.meshes.new(name+'Lens');data.from_pydata(verts,[],faces);data.update();o=bpy.data.objects.new(name+'_'+side,data);bpy.context.collection.objects.link(o);data.materials.append(mat)
   if name=='Iris':
    colour=data.color_attributes.new(name='EyePigment',type='FLOAT_COLOR',domain='POINT');values=[]
    for ring in range(rings+1):
     amount=1-(ring/rings)**4;c=srgb((.10,.045,.015))*(1-amount)+srgb((.60,.35,.095))*amount
     values.extend([(*c,1)]*segments)
    colour.data.foreach_set('color',np.array(values).ravel());node=mat.node_tree.nodes.get('EyePigment')
    if node is None:node=mat.node_tree.nodes.new('ShaderNodeVertexColor');node.name='EyePigment';node.layer_name='EyePigment';mat.node_tree.links.new(node.outputs['Color'],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
   for f in data.polygons:f.use_smooth=True

fit_eyes(mesh)
# Thin paired whiskers leave the upper lip laterally, then sweep behind the face.
whisker_material=material('Whisker_Warm_Gold',(.72,.48,.18),.40);whisker_material.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.32
roots=[]
for sign in [-1,1]:
 hit,normal,_,_=geo.ray_cast(Vector((-.312,sign*.4,.207)),Vector((0,-sign,0)))
 assert hit is not None,'Whisker lip anchor not found'
 roots.append(hit-normal*.001)
for sign,root in zip([-1,1],roots):
 side='L' if sign<0 else 'R'
 guide=[root,root+Vector((.014,sign*.025,0)),root+Vector((-.020,sign*.060,-.008)),root+Vector((-.080,sign*.095,-.003)),root+Vector((-.147,sign*.110,.026))]
 def curve(t):
  u=min(3.99999,t*4);i=int(u);f=u-i;a=guide[max(0,i-1)];b=guide[i];c=guide[i+1];d=guide[min(4,i+2)]
  return .5*((2*b)+(-a+c)*f+(2*a-5*b+4*c-d)*f*f+(-a+3*b-3*c+d)*f*f*f)
 verts=[];faces=[];steps=64;sides=10
 for i in range(steps+1):
  t=i/steps;point=curve(t);tangent=(curve(min(1,t+.001))-curve(max(0,t-.001))).normalized();n=tangent.cross(Vector((0,0,1))).normalized();b=tangent.cross(n).normalized();radius=.0020*(1-t)**.8+.00012
  for k in range(sides):verts.append(tuple(point+radius*(n*math.cos(k*2*math.pi/sides)+b*math.sin(k*2*math.pi/sides))))
 for i in range(steps):
  for k in range(sides):a=i*sides+k;b=i*sides+(k+1)%sides;faces.append((a,b,b+sides,a+sides))
 faces.extend([tuple(reversed(range(sides))),tuple(steps*sides+k for k in range(sides))])
 data=bpy.data.meshes.new('Tapered_Whisker_'+side);data.from_pydata(verts,[],faces);data.update();o=bpy.data.objects.new('Whisker_'+side,data);bpy.context.collection.objects.link(o);data.materials.append(whisker_material);o['WhiskerGuide']=[q for i in range(5) for q in curve(i/4)]
 parameter=data.attributes.new('Whisker_U','FLOAT','POINT');parameter.data.foreach_set('value',np.repeat(np.linspace(0,1,steps+1),sides))
 for face in data.polygons:face.use_smooth=True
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
