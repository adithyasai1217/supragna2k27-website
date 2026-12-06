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
 bmesh.ops.triangulate(bm,faces=caps)
 # Material cuts can meet pre-existing seams. Fill complete boundary loops,
 # including edges outside the original cut border, to close the scalp fully.
 boundary={e for e in bm.edges if e.is_boundary};scalp_caps=[]
 while boundary:
  start=boundary.pop();group={start};pending=[start]
  while pending:
   edge=pending.pop()
   for vertex in edge.verts:
    for other in vertex.link_edges:
     if other in boundary:boundary.remove(other);group.add(other);pending.append(other)
  points=np.array([v.co[:] for edge in group for v in edge.verts]);lo=points.min(0);hi=points.max(0)
  if lo[0]>-.70 and hi[0]<-.40 and lo[2]>.26 and hi[2]<.35:
   # Explicitly walk the rim: holes_fill ignores these source seam loops.
   first=next(iter(group));ordered=[first.verts[0]];current=first.verts[1];used={first}
   while current!=ordered[0]:
    ordered.append(current)
    next_edge=next((edge for edge in current.link_edges if edge in group and edge not in used),None)
    assert next_edge is not None,'Scalp rim must form one closed loop'
    used.add(next_edge);current=next_edge.other_vert(current)
   face=bm.faces.new(ordered);face.normal_update()
   if face.normal.z<0:face.normal_flip()
   assert all(not edge.is_boundary for edge in group),'Scalp opening was not sealed'
   scalp_caps.append(face)
 for face in scalp_caps:
  face.material_index=0;face.smooth=True
  for loop in face.loops:
   for layer in bm.loops.layers.uv.values():loop[layer].uv=(loop.vert.co.x*35,loop.vert.co.y*35)
 bmesh.ops.triangulate(bm,faces=scalp_caps)
 bm.to_mesh(data);bm.free();data.update();mesh['CrownClosed']=True
 print('Scalp boundary loops sealed:',len(scalp_caps),flush=True)
 # The tongue floor must not inherit the white beard/tooth face assignments.
 for f in data.polygons:
  x,y,z=f.center
  if -.425<x<-.31 and .105<z<.143 and abs(y+.02)<.027:f.material_index=4
 rig=bpy.data.objects.get('Crimson_Native_Flight_Rig')
 for obj in list(bpy.context.scene.objects):
  if obj.name in ('Horn_L','Horn_R','Tongue','CrownSeal') or obj.name.startswith('CrownMane_'):bpy.data.objects.remove(obj,do_unlink=True)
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
  if name.startswith('CrownMane_'):
   flow=new.uv_layers.new(name='FlowUV')
   for loop in new.loops:flow.data[loop.index].uv=uv.data[loop.index].uv
  colour=new.color_attributes.new(name='SculptRelief',type='FLOAT_COLOR',domain='POINT')
  for i,p in enumerate(colour.data):
   ring=i//sides;shade=1 if name in ('Tongue','CrownSeal') else .88+.12*math.sin(ring*math.pi/3)**2;p.color=(shade,shade,shade,1)
  if rig:
   group=obj.vertex_groups.new(name=bone);group.add(list(range(len(verts))),1,'REPLACE');obj.parent=rig;mod=obj.modifiers.new('Anatomical attachment','ARMATURE');mod.object=rig
  return obj
 # A rounded, closed scalp volume blends the repaired rim under the mane;
 # the topology seal beneath it remains closed as well.
 crown_material=data.materials[0].copy();crown_material.name='Crown_Crimson'
 crown_shader=next(n for n in crown_material.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 for socket in ['Base Color','Normal']:
  for link in list(crown_shader.inputs[socket].links):crown_material.node_tree.links.remove(link)
 crown_shader.inputs['Roughness'].default_value=.52;crown_shader.inputs['Coat Weight'].default_value=.04
 centres=[];radii=[]
 for i in range(65):
  t=i/64;profile=math.sin(math.pi*t)**.55
  centres.append(Vector((-.618+.156*t,-.005,.282)));radii.append((.050*profile+.0001,.024*profile+.0001))
 solid('CrownSeal',centres,radii,crown_material,'Head')
 # Extend the dragon's actual sculpted brow/crest over the repaired scalp.
 # Retain its real relief, colours and UVs rather than adding a smooth cap.
 selected=[f for f in data.polygons if f.material_index in (0,3) and -.445<f.center.x<-.365 and f.center.z>.252 and abs(f.center.y)<.055]
 assert len(selected)>100,'Sculpted crown donor patch missing'
 ids=sorted({i for f in selected for i in f.vertices});mapping={old:i for i,old in enumerate(ids)}
 verts=[]
 for i in ids:
  x,y,z=data.vertices[i].co;px=-.535+(x+.405)*1.8;py=y*1.1
  surface=.282+.024*math.sqrt(max(0,1-((px+.54)/.078)**2-((py+.005)/.05)**2))
  relief=max(0,float(z)-.252)*.58
  verts.append((px,py,surface-.001+relief))
 new=bpy.data.meshes.new('SculptedCrownSurface');new.from_pydata(verts,[],[tuple(mapping[i] for i in f.vertices) for f in selected]);new.update()
 crest=bpy.data.objects.new('CrownMane_Sculpt',new);bpy.context.collection.objects.link(crest);new.materials.append(data.materials[0])
 for f in new.polygons:f.use_smooth=True
 for old_layer in data.uv_layers:
  layer=new.uv_layers.new(name=old_layer.name)
  for face,old_face in zip(new.polygons,selected):
   for loop,old_loop in zip(face.loop_indices,old_face.loop_indices):layer.data[loop].uv=old_layer.data[old_loop].uv
 colour=new.color_attributes.new(name='SculptRelief',type='FLOAT_COLOR',domain='POINT')
 for i,old in enumerate(ids):colour.data[i].color=data.color_attributes['SculptRelief'].data[old].color
 if rig:
  group=crest.vertex_groups.new(name='Head');group.add(list(range(len(verts))),1,'REPLACE');crest.parent=rig;mod=crest.modifiers.new('Skull attachment','ARMATURE');mod.object=rig
 print('Sculpted crown:',len(selected),'source relief faces',flush=True)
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
  t=i/24;centres.append(Vector((-.44+.070*t,-.02,.116+.003*math.sin(math.pi*t))))
  width=.014*math.sin(math.pi*(.08+.90*t))**.55+.0002;radii.append((width,.002))
 solid('Tongue',centres,radii,data.materials[4],'Jaw')
 mesh['HornCount']=2;print('Final parts:',len(cut),'old horn faces removed; exactly two new horns and red tongue',flush=True)
