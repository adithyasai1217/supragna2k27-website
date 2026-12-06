"""Reference finish: relief shading, lacquer, micro normals and whole hair locks.

The source sculpt retains its two horns; the centre loop, hip seam and eye
mechanisms receive targeted corrections before the material finish.
"""
import bpy,os,math,heapq,sys,numpy as np

def linear(rgb):
 a=np.asarray(rgb);return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)

def normal_image(name,h,strength):
 image=bpy.data.images.get(name) or bpy.data.images.new(name,width=h.shape[1],height=h.shape[0],alpha=False)
 dx=(np.roll(h,-1,axis=1)-np.roll(h,1,axis=1))*strength;dy=(np.roll(h,-1,axis=0)-np.roll(h,1,axis=0))*strength
 n=np.stack((-dx,-dy,np.ones_like(h)),axis=-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
 image.colorspace_settings.name='Non-Color';image.pixels.foreach_set(np.concatenate((n*.5+.5,np.ones((*h.shape,1))),axis=-1).astype(np.float32).ravel())
 os.makedirs('art/textures',exist_ok=True);image.filepath_raw=os.path.abspath('art/textures/'+name+'.png');image.file_format='PNG';image.save();image.pack();return image

def detail_sculpt(mesh):
 data=mesh.data;data.update();v=np.array([p.co[:] for p in data.vertices]);norm=np.array([p.normal[:] for p in data.vertices]);faces=list(data.polygons)
 centres=np.array([v[list(f.vertices)].mean(axis=0) for f in faces]);x,y,z=centres.T
 anatomy=data.attributes.get('AnatomyRole')
 if anatomy is None:
  anatomy=data.attributes.new('AnatomyRole','INT','FACE');anatomy.data.foreach_set('value',np.array([f.material_index for f in faces],np.int32))
 labels=np.empty(len(faces),np.int32);anatomy.data.foreach_get('value',labels);labels=labels.copy()
 # Work along the connected sculpt, rather than projecting colours through it.
 edges=np.array([e.vertices[:] for e in data.edges],np.int32);a,b=edges.T;length=np.linalg.norm(v[a]-v[b],axis=1)
 degree=np.bincount(edges.ravel(),minlength=len(v));sums=np.zeros_like(v);np.add.at(sums,a,v[b]);np.add.at(sums,b,v[a])
 mean=sums/np.maximum(1,degree[:,None])
 # Correct edge ordering for the average local sampling distance.
 edge_sum=np.bincount(np.r_[a,b],weights=np.r_[length,length],minlength=len(v));spacing=edge_sum/np.maximum(1,degree)
 relief=np.einsum('ij,ij->i',mean-v,norm)/np.maximum(spacing,1e-7)
 positive=max(float(np.percentile(relief,94)),.025);negative=max(float(np.percentile(-relief,94)),.025)
 cavity=np.clip((relief-.010)/positive,0,1);convex=np.clip((-relief-.01)/negative,0,1)
 tone=np.clip(.94-.48*cavity+.06*convex,.42,1)
 cost=length*(1+5*np.linalg.norm(norm[a]-norm[b],axis=1))
 source=np.r_[a,b];dest=np.r_[b,a];weight=np.r_[cost,cost];order=np.argsort(source);dest=dest[order];weight=weight[order];offset=np.r_[0,np.bincount(source,minlength=len(v)).cumsum()]

 def locks(face_mask,tip_mask,kind):
  eligible=np.zeros(len(v),bool)
  for f in np.where(face_mask)[0]:eligible[list(faces[f].vertices)]=True
  tip_mask=tip_mask&eligible;parent=np.arange(len(v),dtype=np.int32)
  def find(i):
   while parent[i]!=i:parent[i]=parent[parent[i]];i=int(parent[i])
   return i
  for i,j in edges[tip_mask[a]&tip_mask[b]]:
   i=find(int(i));j=find(int(j))
   if i!=j:parent[j]=i
  groups={}
  for i in np.where(tip_mask)[0]:groups.setdefault(find(int(i)),[]).append(int(i))
  groups=[ids for ids in groups.values() if len(ids)>35];groups.sort(key=lambda ids:float(v[ids,2].mean()))
  distance=np.full(len(v),np.inf);owner=np.full(len(v),-1,np.int32);queue=[]
  for rank,ids in enumerate(groups):
   for i in ids:distance[i]=0;owner[i]=rank;heapq.heappush(queue,(0,i,rank))
  while queue:
   d,i,label=heapq.heappop(queue)
   if d>distance[i]+1e-10:continue
   for at in range(offset[i],offset[i+1]):
    j=int(dest[at]);candidate=d+weight[at]
    if eligible[j] and candidate<distance[j]:distance[j]=candidate;owner[j]=label;heapq.heappush(queue,(candidate,j,label))
  red_locks=0
  for f in np.where(face_mask)[0]:
   ids=owner[list(faces[f].vertices)];ids=ids[ids>=0]
   if len(ids):
    rank=int(np.bincount(ids,minlength=max(1,len(groups))).argmax())
    red=(rank%3!=1) if kind=='mane' else (rank%2==0)
    if red:labels[f]=3;red_locks+=1
  print('WHOLE LOCKS',kind,len(groups),'tip components;',red_locks,'crimson faces',flush=True)

 vx,vy,vz=v.T
 locks((labels==2)&(x<-.49)&(z>-.10),(vx<-.84)&(vz>-.1),'mane')
 locks((labels==2)&(x>.45)&(z>-.1),(vx<.60)&(vz>.09),'tail')
 # Complete each connected horn island instead of leaving cream/red streaks
 # where an old paint mask clipped its curved surface.
 horn_region=(vx>-.78)&(vx<-.46)&(vz>.32);parent=np.arange(len(v),dtype=np.int32)
 def root_of(i):
  while parent[i]!=i:parent[i]=parent[parent[i]];i=int(parent[i])
  return i
 for i,j in edges[horn_region[a]&horn_region[b]]:
  i=root_of(int(i));j=root_of(int(j))
  if i!=j:parent[j]=i
 votes={}
 for f,label in zip(faces,anatomy.data):
  ids=[i for i in f.vertices if horn_region[i]]
  if ids:
   group=root_of(int(ids[0]));total,gold=votes.get(group,(0,0));votes[group]=(total+1,gold+int(label.value==1))
 horn_groups={group for group,(total,gold) in votes.items() if total>30 and gold/total>.45}
 for f in faces:
  ids=[i for i in f.vertices if horn_region[i]]
  if ids and root_of(int(ids[0])) in horn_groups:labels[f.index]=1
 # A broad ventral plate chain stays clear of the outer limbs and hair.
 belly=[(-.47,.16),(-.58,.15),(-.65,.10),(-.68,.03),(-.68,-.05),(-.62,-.14),(-.51,-.205),(-.36,-.265),(-.20,-.25),(-.08,-.18),(0,-.045),(.10,.015),(.18,-.015),(.26,-.10),(.35,-.145),(.45,-.095),(.53,-.057),(.62,-.10),(.71,-.17),(.80,-.205),(.88,-.17),(.91,-.08)]
 distance=np.full(len(faces),10.)
 for p,q in zip(belly,belly[1:]):
  p=np.array(p);delta=np.array(q)-p;t=np.clip(((x-p[0])*delta[0]+(z-p[1])*delta[1])/(delta@delta),0,1)
  distance=np.minimum(distance,np.hypot(x-p[0]-t*delta[0],z-p[1]-t*delta[1]))
 width=np.where(x<-.42,.032,np.where(x<.30,.026,np.where(x<.60,.018,.012)))
 ventral=(distance<width)&(abs(y+.01)<.075)&(labels==0);labels[ventral]=1
 # Distinguish the inner mouth from the exterior beard; ivory tooth material.
 teeth=np.isin(labels,[1,2])&(x>-.45)&(x<-.275)&(z>.095)&(z<.19)
 teeth|=(x>-.405)&(x<-.275)&(z>.133)&(z<.178)
 inside=(x>-.46)&(x<-.29)&(z>.095)&(z<.182)&(abs(y+.02)<.027)&(labels==0)&~teeth
 tongue=(x>-.43)&(x<-.295)&(z>.108)&(z<.157)&(abs(y+.02)<.019)
 labels[inside]=4;labels[teeth]=5;labels[tongue]=4
 while len(data.materials)>3:data.materials.pop(index=len(data.materials)-1)
 for name in ['Crimson_Mane_Locks','Tongue_Red','White_Teeth']:
  material=bpy.data.materials.new(name);material.use_nodes=True;data.materials.append(material)
 for f,label in zip(faces,labels):f.material_index=int(label)
 # Neutral relief is multiplied within each material: no red/ivory blending.
 horn_vertex=np.zeros(len(v),bool)
 for f in np.where((labels==1)&(x<-.47)&(z>.29))[0]:horn_vertex[list(faces[f].vertices)]=True
 along=(vx+.50)*-.82+(vz-.30)*.57;band=np.abs((along*43)%1-.5);rings=np.clip((band-.018)/.055,0,1);rings=rings*rings*(3-2*rings)
 tone[horn_vertex]*=(.58+.42*rings[horn_vertex])
 tooth_vertex=np.zeros(len(v),bool)
 for f in np.where(np.isin(labels,[4,5]))[0]:tooth_vertex[list(faces[f].vertices)]=True
 tone[tooth_vertex]=1
 for old in list(data.color_attributes):data.color_attributes.remove(old)
 attribute=data.color_attributes.new(name='SculptRelief',type='FLOAT_COLOR',domain='POINT');attribute.data.foreach_set('color',np.column_stack((tone,tone,tone,np.ones(len(v)))).astype(np.float32).ravel())
 # Small embedded tangent-space maps add grain and hair striation without a
 # custom browser shader. Their scale is intentionally below the sculpted scales.
 size=256;uu,vv=np.meshgrid(np.arange(size)/size,np.arange(size)/size)
 grain=.45*np.sin(2*math.pi*(uu*17+vv*11))+.25*np.sin(2*math.pi*(uu*31-vv*23))+.15*np.sin(2*math.pi*(uu*53+vv*47))
 micro=normal_image('Crimson_Micro_Normal',grain,1.0)
 strands=np.sin(2*math.pi*(vv*14+.06*np.sin(uu*2*math.pi*2)))
 hair=normal_image('Crimson_Hair_Normal',strands,.35)
 loop_vertices=np.empty(len(data.loops),np.int32);data.loops.foreach_get('vertex_index',loop_vertices);loop_faces=np.empty(len(data.loops),np.int32)
 for f in faces:loop_faces[f.loop_start:f.loop_start+f.loop_total]=f.index
 points=v[loop_vertices];face_normal=np.array([f.normal[:] for f in faces]);axis=np.argmax(abs(face_normal),axis=1)[loop_faces]
 uv=np.zeros((len(points),2),np.float32)
 for dimension,pair in [(0,(1,2)),(1,(0,2)),(2,(0,1))]:
  mask=axis==dimension;uv[mask]=points[mask][:,pair]*35
 flow=np.column_stack((points[:,0]*10,(points[:,1]*.8+points[:,2]*.4)*18)).astype(np.float32)
 beard=(points[:,0]>-.55)&(points[:,0]<-.29)&(points[:,2]<.16);flow[beard]=np.column_stack((points[beard,2]*10,(points[beard,0]*.8+points[beard,1]*.4)*18))
 for name,values in [('SurfaceUV',uv),('FlowUV',flow)]:
  layer=data.uv_layers.get(name) or data.uv_layers.new(name=name);layer.data.foreach_set('uv',values.ravel())
 data.uv_layers.active=data.uv_layers['SurfaceUV']
 palette=[((.77,.025,.040),.14,.34),((.94,.65,.22),.78,.25),((.96,.83,.64),.0,.43),((.67,.020,.032),.06,.38),((.72,.025,.06),0,.42),((.98,.98,.98),0,.30)]
 for i,(rgb,metal,rough) in enumerate(palette):
  material=data.materials[i];material.use_nodes=True;nodes=material.node_tree.nodes;links=material.node_tree.links
  nodes.clear();out=nodes.new('ShaderNodeOutputMaterial');shader=nodes.new('ShaderNodeBsdfPrincipled');links.new(shader.outputs['BSDF'],out.inputs['Surface'])
  shader.inputs['Base Color'].default_value=(*linear(rgb),1);shader.inputs['Metallic'].default_value=metal;shader.inputs['Roughness'].default_value=rough
  if i in (0,3):shader.inputs['Coat Weight'].default_value=.12;shader.inputs['Coat Roughness'].default_value=.24
  if i in (2,3):shader.inputs['Sheen Weight'].default_value=.15
  # Blender preview matches glTF's baseColorFactor * COLOR_0 shading.
  colour=nodes.new('ShaderNodeVertexColor');colour.layer_name='SculptRelief';mix=nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;mix.inputs[1].default_value=(*linear(rgb),1);links.new(colour.outputs['Color'],mix.inputs[2]);links.new(mix.outputs['Color'],shader.inputs['Base Color'])
  if i in (0,1,2,3):
   image=nodes.new('ShaderNodeTexImage');image.image=hair if i in (2,3) else micro;image.extension='REPEAT'
   coord=nodes.new('ShaderNodeUVMap');coord.uv_map='FlowUV' if i in (2,3) else 'SurfaceUV';links.new(coord.outputs['UV'],image.inputs['Vector'])
   normal=nodes.new('ShaderNodeNormalMap');normal.inputs['Strength'].default_value=.12 if i==0 else .08 if i==1 else .18;links.new(image.outputs['Color'],normal.inputs['Color']);links.new(normal.outputs['Normal'],shader.inputs['Normal'])
 mesh['Finish']='Reference lacquer, neutral sculpt relief, paired red/ivory locks, embedded micro normals'
 data.update()

if __name__=='__main__':
 files=['crimson-refined.blend'] if '--static-only' in sys.argv else ['crimson-refined.blend','crimson-refined-rigged.blend']
 for filename in files:
  bpy.ops.wm.open_mainfile(filepath=os.path.abspath('art/'+filename))
  sys.path.insert(0,os.path.abspath('scripts'))
  from correct_crimson_anatomy import remove_centre_appendage,animate_eyes,soften_hip_weights
  remove_centre_appendage(bpy.data.objects['Crimson_Refined_Sculpt'])
  soften_hip_weights(bpy.data.objects['Crimson_Refined_Sculpt'])
  animate_eyes()
  rig=bpy.data.objects.get('Crimson_Native_Flight_Rig')
  if rig:
   from animate_crimson import animate_rig
   animate_rig(rig)
  detail_sculpt(bpy.data.objects['Crimson_Refined_Sculpt'])
  from finalize_crimson_parts import finalize_parts
  finalize_parts(bpy.data.objects['Crimson_Refined_Sculpt'])
  output=filename.replace('refined','detailed');bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/'+output))
  rig=bpy.data.objects.get('Crimson_Native_Flight_Rig')
  if rig:
   bpy.ops.object.select_all(action='DESELECT')
   for obj in bpy.context.scene.objects:
    if obj.type in ('MESH','ARMATURE'):obj.select_set(True)
   bpy.context.view_layer.objects.active=rig
   # glTF uses baseColorFactor * COLOR_0. Keep Blender's preview multiply
   # in the saved master, but export the constant palette plus neutral relief.
   for material in bpy.data.objects['Crimson_Refined_Sculpt'].data.materials:
    shader=next(n for n in material.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    for link in list(shader.inputs['Base Color'].links):material.node_tree.links.remove(link)
   for obj in bpy.context.scene.objects:
    if obj.type=='MESH' and obj.name.startswith('Iris_') and obj.data.color_attributes:
     obj.data.color_attributes.active_color.name='SculptRelief'
   bpy.ops.export_scene.gltf(filepath=os.path.abspath('tmp/crimson-detailed-raw.glb'),export_format='GLB',use_selection=True,export_skins=True,export_animations=True,export_animation_mode='ACTIONS',export_extras=True,export_force_sampling=True,export_tangents=True,export_vertex_color='NAME',export_vertex_color_name='SculptRelief')
