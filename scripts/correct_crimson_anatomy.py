import bpy,bmesh,os,numpy as np,heapq
from mathutils import Vector

def remove_centre_appendage(mesh):
 """Separate the loop from the two horn tips by surface distance, not depth paint."""
 bm=bmesh.new();bm.from_mesh(mesh.data);bm.verts.ensure_lookup_table();bm.verts.index_update()
 v=np.array([p.co[:] for p in bm.verts]);allowed=(v[:,0]>-.76)&(v[:,0]<-.43)&(v[:,2]>.315)
 # Above this plane the source has two genuine horn tips and one curved loop.
 tip=allowed&(v[:,2]>.37);seen=set();groups=[]
 for i in np.where(tip)[0]:
  if int(i) in seen:continue
  group=[];queue=[int(i)];seen.add(int(i))
  while queue:
   a=queue.pop();group.append(a)
   for edge in bm.verts[a].link_edges:
    b=edge.other_vert(bm.verts[a]).index
    if tip[b] and b not in seen:seen.add(b);queue.append(b)
  if len(group)>100:groups.append(group)
 loop=next(g for g in groups if v[g,0].mean()>-.61)
 distance=np.full(len(v),np.inf);owner=np.full(len(v),-1);queue=[]
 for rank,group in enumerate(groups):
  for i in group:distance[i]=0;owner[i]=rank;heapq.heappush(queue,(0,i,rank))
 while queue:
  d,i,label=heapq.heappop(queue)
  if d>distance[i]+1e-10:continue
  for edge in bm.verts[i].link_edges:
   j=edge.other_vert(bm.verts[i]).index;nd=d+(bm.verts[i].co-bm.verts[j].co).length
   if allowed[j] and nd<distance[j]:distance[j]=nd;owner[j]=label;heapq.heappush(queue,(nd,j,label))
 selected=set(np.where((owner==groups.index(loop))&(v[:,2]>.327))[0].tolist())
 faces=[f for f in bm.faces if any(p.index in selected for p in f.verts)]
 assert 300<len(faces)<3000,('Unexpected centre appendage selection',len(faces))
 boundary={edge for face in faces for edge in face.edges if any(other not in faces for other in edge.link_faces)}
 bmesh.ops.delete(bm,geom=faces,context='FACES_ONLY')
 boundary=[e for e in boundary if e.is_valid and e.is_boundary]
 caps=bmesh.ops.holes_fill(bm,edges=boundary,sides=0).get('faces',[])
 for f in caps:f.material_index=0;f.smooth=True
 bmesh.ops.triangulate(bm,faces=caps)
 bm.to_mesh(mesh.data);bm.free();mesh.data.update();mesh['HornCount']=2
 print('Removed centre loop:',len(faces),'faces; preserved two horn tips',flush=True)

def animate_eyes():
 for side in ['L','R']:
  iris=bpy.data.objects['Iris_'+side];pupil=bpy.data.objects['Pupil_'+side]
  coords=np.array([p.co[:] for p in iris.data.vertices]);mean=coords.mean(0)
  _,_,axis=np.linalg.svd(coords-mean,full_matrices=False);normal=Vector(axis[-1]);sign=-1 if side=='L' else 1
  if normal.y*sign<0:normal=-normal
  h=Vector((1,0,0));h=(h-normal*h.dot(normal)).normalized();up=normal.cross(h).normalized()
  if up.z<0:up=-up
  base=Vector(coords[:32].mean(0))-normal*.0055
  original=[p.co.copy() for p in pupil.data.vertices];pupil.shape_key_add(name='Basis')
  specs=[('Look_Forward',.004,0,1),('Look_Back',-.004,0,1),('Look_Up',0,.0014,1),('Look_Down',0,-.0014,1),('Pupil_Dilate',0,0,1.2)]
  keys=[]
  for name,dx,dz,dilation in specs:
   key=pupil.shape_key_add(name=name);keys.append(key)
   for p,old in zip(key.data,original):
    rel=old-base;x=rel.dot(h)*dilation+dx;z=rel.dot(up)+dz
    depth=.0055*(1-(x/.021)**2-(z/.0105)**2)+.00016
    p.co=base+h*x+up*z+normal*depth
  # Quiet holds alternate with short refocusing movements; paired eyes agree.
  poses=[(0,0,0,.2),(.65,0,0,.2),(.95,.85,.15,.4),(1.7,.85,.15,.4),(2.1,.25,-.3,.1),(2.8,.25,-.3,.1),(3.15,-.65,.25,.6),(4.1,-.65,.25,.6),(4.45,.45,0,.3),(5.3,.45,0,.3),(5.65,-.3,-.2,.5),(6.4,-.3,-.2,.5),(6.8,0,0,.2),(7.5,0,0,.2)]
  for t,x,z,d in poses:
   for key,value in zip(keys,[max(0,x),max(0,-x),max(0,z),max(0,-z),d]):
    key.value=value;key.keyframe_insert(data_path='value',frame=1+t*30)
  pupil.data.shape_keys.animation_data.action.name='Crimson_Gaze_'+side
  pupil['GazeMechanism']='Conforming pupil refocus and dilation; paired gaze with eye-bone blinks'
 bpy.context.scene.frame_set(1)


def soften_hip_weights(mesh):
 # Smooth only the shallow hip seam where adjacent source vertices switch
 # between torso and hind-leg influences. Keep the distal paw weights intact.
 if not mesh.vertex_groups:return
 data=mesh.data;v=np.array([p.co[:] for p in data.vertices]);n=len(v);groups=len(mesh.vertex_groups)
 distance=np.minimum(np.linalg.norm(v-np.array((.225,.05,-.17)),axis=1),np.linalg.norm(v-np.array((.225,-.05,-.17)),axis=1))
 blend=np.clip((.075-distance)/.04,0,1)*.995;ids=np.where(blend>0)[0]
 weights=np.zeros((n,groups),np.float32)
 for vertex in data.vertices:
  for g in vertex.groups:weights[vertex.index,g.group]=g.weight
 original=weights.copy();edges=np.array([edge.vertices[:] for edge in data.edges]);a,b=edges.T;degree=np.bincount(edges.ravel(),minlength=n)
 local=(blend[a]>0)|(blend[b]>0);a=a[local];b=b[local]
 for _ in range(96):
  total=np.zeros_like(weights);np.add.at(total,a,weights[b]);np.add.at(total,b,weights[a]);average=total/np.maximum(1,degree[:,None])
  weights[ids]=original[ids]*(1-blend[ids,None])+average[ids]*blend[ids,None]
 for i in ids:
  for group in mesh.vertex_groups:group.remove([int(i)])
  top=np.argsort(weights[i])[-4:];total=weights[i,top].sum()
  for index in top:
   value=float(weights[i,index]/total)
   if value>0:mesh.vertex_groups[int(index)].add([int(i)],value,'REPLACE')
 print('Softened local hip seam:',len(ids),'vertices',flush=True)
