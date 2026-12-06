"""Explicit paired horns and a jaw-bound tongue, separate from mane paint."""
import bpy,bmesh,math,numpy as np
from mathutils import Vector

def finalize_parts(mesh):
 data=mesh.data
 # Remove every old gold horn branch, including the short third prong/root.
 bm=bmesh.new();bm.from_mesh(data)
 cut=[f for f in bm.faces if f.material_index==1 and -.80<f.calc_center_median().x<-.43 and f.calc_center_median().z>.278]
 border={e for f in cut for e in f.edges if any(other not in cut for other in e.link_faces)}
 bmesh.ops.delete(bm,geom=cut,context='FACES_ONLY')
 caps=bmesh.ops.holes_fill(bm,edges=[e for e in border if e.is_valid and e.is_boundary],sides=0).get('faces',[])
 for f in caps:f.material_index=0;f.smooth=True
 bmesh.ops.triangulate(bm,faces=caps);bm.to_mesh(data);bm.free();data.update()
 # The tongue floor must not inherit the white beard/tooth face assignments.
 for f in data.polygons:
  x,y,z=f.center
  if -.425<x<-.31 and .105<z<.143 and abs(y+.02)<.027:f.material_index=4
 rig=bpy.data.objects.get('Crimson_Native_Flight_Rig')
 for obj in list(bpy.context.scene.objects):
  if obj.name in ('Horn_L','Horn_R','Tongue'):bpy.data.objects.remove(obj,do_unlink=True)
 def solid(name,centres,radii,mat,bone):
  verts=[];faces=[];sides=24
  for i,(point,radius) in enumerate(zip(centres,radii)):
   tangent=(centres[min(i+1,len(centres)-1)]-centres[max(0,i-1)]).normalized()
   axis=Vector((0,1,0));axis=(axis-tangent*axis.dot(tangent)).normalized();other=tangent.cross(axis).normalized()
   for j in range(sides):
    angle=j/sides*math.tau;verts.append(tuple(point+axis*(radius[0]*math.cos(angle))+other*(radius[1]*math.sin(angle))))
  for i in range(len(centres)-1):
   for j in range(sides):
    a=i*sides+j;b=i*sides+(j+1)%sides;faces.extend([(a,b,b+sides),(a,b+sides,a+sides)])
  for ids in [list(range(sides-1,-1,-1)),[(len(centres)-1)*sides+j for j in range(sides)]]:
   for j in range(1,sides-1):faces.append((ids[0],ids[j],ids[j+1]))
  new=bpy.data.meshes.new(name+'Surface');new.from_pydata(verts,[],faces);new.update();obj=bpy.data.objects.new(name,new);bpy.context.collection.objects.link(obj);new.materials.append(mat)
  for f in new.polygons:f.use_smooth=True
  uv=new.uv_layers.new(name='SurfaceUV')
  for loop in new.loops:
   ring,segment=divmod(loop.vertex_index,sides);uv.data[loop.index].uv=(ring/(len(centres)-1),segment/sides)
  colour=new.color_attributes.new(name='SculptRelief',type='FLOAT_COLOR',domain='POINT')
  for i,p in enumerate(colour.data):
   ring=i//sides;shade=1 if name=='Tongue' else .88+.12*math.sin(ring*math.pi/3)**2;p.color=(shade,shade,shade,1)
  if rig:
   group=obj.vertex_groups.new(name=bone);group.add(list(range(len(verts))),1,'REPLACE');obj.parent=rig;mod=obj.modifiers.new('Anatomical attachment','ARMATURE');mod.object=rig
  return obj
 horn_gold=data.materials[1].copy();horn_gold.name='Horn_Gold'
 shader=next(n for n in horn_gold.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 for socket in ['Base Color','Normal']:
  for link in list(shader.inputs[socket].links):horn_gold.node_tree.links.remove(link)
 shader.inputs['Roughness'].default_value=.30
 tongue_shader=next(n for n in data.materials[4].node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 tongue_shader.inputs['Roughness'].default_value=.65;tongue_shader.inputs['Specular IOR Level'].default_value=.12;tongue_shader.inputs['Coat Weight'].default_value=0
 for sign,side in [(-1,'L'),(1,'R')]:
  centres=[];radii=[]
  for i in range(41):
   t=i/40
   # Broad skull root, swept shaft and one upward tapered tip per side.
   x=-.49-.20*t+.035*t*t;z=.265+.17*t-.032*math.sin(math.pi*t);y=sign*(.033+.014*math.sin(math.pi*t))
   radius=.021*(1-t)**.8+.00012;centres.append(Vector((x,y,z)));radii.append((radius*.72,radius))
  obj=solid('Horn_'+side,centres,radii,horn_gold,'Head');obj['Anatomy']='One unbranched closed horn'
 centres=[];radii=[]
 for i in range(25):
  t=i/24;centres.append(Vector((-.435+.126*t,-.02,.125+.005*math.sin(math.pi*t))))
  width=.017*math.sin(math.pi*(.08+.90*t))**.55+.0002;radii.append((width,.0025))
 solid('Tongue',centres,radii,data.materials[4],'Jaw')
 mesh['HornCount']=2;print('Final parts:',len(cut),'old horn faces removed; exactly two new horns and red tongue',flush=True)
