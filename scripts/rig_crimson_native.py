"""Articulate the refined native sculpt without cutting or replacing anatomy."""
import bpy,os,math,heapq,numpy as np
from mathutils import Vector,Quaternion
from mathutils.bvhtree import BVHTree
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('art/crimson-refined.blend'))
mesh=bpy.data.objects['Crimson_Refined_Sculpt'];eyes=[o for o in bpy.context.scene.objects if o.name.startswith(('Iris_','Pupil_'))];whiskers=[o for o in bpy.context.scene.objects if o.name.startswith('Whisker_')]
raw=np.empty(len(mesh.data.vertices)*3,np.float32);mesh.data.vertices.foreach_get('co',raw);v=raw.reshape((-1,3))
path=np.array([(.84,0,-.19),(.72,0,-.18),(.58,0,-.07),(.47,0,-.06),(.34,0,-.13),(.24,0,-.07),(.14,0,.04),(.04,0,.10),(-.08,0,.02),(-.19,0,-.15),(-.32,0,-.20),(-.48,0,-.17),(-.65,0,-.10),(-.74,0,.04),(-.69,0,.18),(-.52,0,.25)])
# Smooth the bind guide, then place spine joints at equal arc lengths.
pad=np.vstack((path[0],path,path[-1]));samples=[]
for i in range(len(path)-1):
 a,b,c,d=pad[i:i+4]
 for t in np.linspace(0,1,12,endpoint=False):samples.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t))
samples=np.vstack((samples,path[-1]));arc=np.r_[0,np.linalg.norm(np.diff(samples,axis=0),axis=1).cumsum()];joints=np.array([np.interp(np.linspace(0,arc[-1],33),arc,samples[:,k]) for k in range(3)]).T
# Fit joint centres into actual sculpt volumes, including the asymmetric feet.
volume=BVHTree.FromObject(mesh,bpy.context.evaluated_depsgraph_get())
def intervals(x,z):
 hits=[];start=Vector((float(x),-.6,float(z)))
 for _ in range(14):
  hit,_,_,_=volume.ray_cast(start,Vector((0,1,0)),1.3)
  if hit is None or hit.y>.6:break
  hits.append(float(hit.y));start=hit+Vector((0,.00003,0))
 return [(hits[i],hits[i+1]) for i in range(0,len(hits)-1,2) if hits[i+1]-hits[i]>.001]
def fit(point):
 x,y,z=map(float,point)
 for radius in [0,.004,.008,.014]:
  candidates=[]
  for dx,dz in [(0,0),(radius,0),(-radius,0),(0,radius),(0,-radius)]:
   for a,b in intervals(x+dx,z+dz):candidates.append((abs((a+b)/2-y)+radius*.2,(x+dx,(a+b)/2,z+dz)))
  if candidates:return np.array(min(candidates)[1])
 return np.array(point)
for i,point in enumerate(joints):joints[i]=fit(point)
bpy.ops.object.armature_add(enter_editmode=True);rig=bpy.context.object;rig.name='Crimson_Native_Flight_Rig';arm=rig.data;arm.edit_bones.remove(arm.edit_bones[0]);roles={}
def bone(name,head,tail,parent=None,role='body',**props):
 b=arm.edit_bones.new(name);b.head=Vector(head);b.tail=Vector(tail)
 if parent:b.parent=arm.edit_bones[parent]
 roles[name]=dict(role=role,**props)
bone('Root',(0,0,0),(0,0,.1),role='root')
for i,h in enumerate(joints):bone(f'NativeSpine_{i:02d}',h,joints[min(32,i+1)] if i<32 else h+np.array((.06,0,0)),f'NativeSpine_{i-1:02d}' if i else 'Root',index=i)
bone('Head',joints[-1],fit((-.28,0,.24)),'NativeSpine_32',role='head')
bone('Jaw',(-.46,0,.17),(-.34,0,.12),'Head',role='jaw')
bone('Tail_Plume_0',(.87,0,-.07),(.91,0,.12),'NativeSpine_00',role='tail',lag=0)
bone('Tail_Plume_1',(.91,0,.12),(.69,0,.24),'Tail_Plume_0',role='tail',lag=.6)
limbs={}
for side,sign in [('L',-1),('R',1)]:
 fore=[(-.52,sign*.075,-.17),(-.50,sign*.13,-.28),(-.60,sign*.15,-.385),(-.67,sign*.15,-.40)] if sign<0 else [(-.65,sign*.065,-.16),(-.81,sign*.12,-.225),(-.80,sign*.15,-.285),(-.78,sign*.16,-.32)]
 hind=[(.20,sign*.07,-.14),(.32,sign*.12,-.25),(.23,sign*.15,-.34),(.19,sign*.16,-.365)] if sign<0 else [(.10,sign*.06,-.14),(.15,sign*.11,-.25),(.00,sign*.14,-.34),(-.035,sign*.15,-.36)]
 for kind,points in [('Fore',fore),('Hind',hind)]:
  points=[fit(point) for point in points]
  limbs[(kind,side)]=np.array(points);nearest=int(np.argmin(np.linalg.norm(joints-np.array(points[0]),axis=1)))
  for k in range(3):bone(f'{kind}_{side}_{k}',points[k],points[k+1],f'NativeSpine_{nearest:02d}' if k==0 else f'{kind}_{side}_{k-1}',role='limb',joint=k,lag=(0 if kind=='Fore' else 2.0)+(0 if side=='L' else 1.0))
for side in ['L','R']:
 eye=next(o for o in eyes if o.name=='Iris_'+side);center=np.array([sum(c[k] for c in [vert.co for vert in eye.data.vertices])/len(eye.data.vertices) for k in range(3)])
 bone('Eye_'+side,center,center+np.array((0,0,.02)),'Head',role='eye')
for whisker in whiskers:
 side=whisker.name.rsplit('_',1)[-1];guide=np.array(whisker['WhiskerGuide']).reshape((-1,3))
 for i in range(4):bone(f'Whisker_{side}_{i}',guide[i],guide[i+1],'Head' if i==0 else f'Whisker_{side}_{i-1}',role='whisker',lag=i*.45+(0 if side=='L' else .4),joint=i)
bpy.ops.object.mode_set(mode='OBJECT')
for name,props in roles.items():
 for key,value in props.items():arm.bones[name][key]=value
# Topology-aware binding: surface distances cannot jump across the curled pose's
# air gaps. Seed rays originate inside the fitted bones, then walk mesh edges.
names=list(roles);lookup={name:i for i,name in enumerate(names)}
edges=np.empty(len(mesh.data.edges)*2,np.int32);mesh.data.edges.foreach_get('vertices',edges);edges=edges.reshape((-1,2));ea,eb=edges.T
lengths=np.linalg.norm(v[ea]-v[eb],axis=1);source=np.r_[ea,eb];destination=np.r_[eb,ea];cost=np.r_[lengths,lengths];order=np.argsort(source);destination=destination[order];cost=cost[order];offset=np.r_[0,np.bincount(source,minlength=len(v)).cumsum()]
travel=np.full(len(v),np.inf);owner=np.full(len(v),-1,np.int32);queue=[];body_seeds=[]
for name,info in roles.items():
 if info['role'] in ('root','eye','jaw','mane','tail','whisker') or name=='NativeSpine_32':continue
 bone=arm.bones[name];a=bone.head_local;b=bone.tail_local;axis=(b-a).normalized();reference=Vector((0,0,1)) if abs(axis.z)<.95 else Vector((1,0,0));radial=axis.cross(reference).normalized();radial2=axis.cross(radial).normalized()
 reach={'body':.14,'head':.14,'limb':.10,'mane':.12,'tail':.16}[info['role']]
 for fraction in [.20,.50,.80]:
  point=a.lerp(b,fraction)
  for j in range(12):
   direction=radial*math.cos(j*math.pi/6)+radial2*math.sin(j*math.pi/6)
   hit,_,face,_=volume.ray_cast(point,direction,reach)
   if hit is None:continue
   for index in mesh.data.polygons[face].vertices:
    d=(Vector(v[index])-point).length
    if info['role']=='body':body_seeds.append((d,int(index),lookup[name]))
    if d<travel[index]:travel[index]=d;owner[index]=lookup[name];heapq.heappush(queue,(d,int(index),lookup[name]))
assert queue,'The bind guide must intersect the sculpt'
seed_ids=np.where(owner>=0)[0];seed_owner=owner[seed_ids].copy()
while queue:
 distance,index,label=heapq.heappop(queue)
 if owner[index]!=label or distance>travel[index]+1e-10:continue
 for at in range(int(offset[index]),int(offset[index+1])):
  other=int(destination[at]);candidate=distance+float(cost[at])
  if candidate<travel[other]:travel[other]=candidate;owner[other]=label;heapq.heappush(queue,(candidate,other,label))
# Infer each limb's attachment along the body from surface paths, rather than
# the nearest point across the folded standing pose.
body_distance=np.full(len(v),np.inf);body_owner=np.full(len(v),-1,np.int32);body_queue=[]
for distance,index,label in body_seeds:
 if distance<body_distance[index]:body_distance[index]=distance;body_owner[index]=label;heapq.heappush(body_queue,(distance,index,label))
while body_queue:
 distance,index,label=heapq.heappop(body_queue)
 if body_owner[index]!=label or distance>body_distance[index]+1e-10:continue
 for at in range(int(offset[index]),int(offset[index+1])):
  other=int(destination[at]);candidate=distance+float(cost[at])
  if candidate<body_distance[other]:body_distance[other]=candidate;body_owner[other]=label;heapq.heappush(body_queue,(candidate,other,label))
missing=np.where(owner<0)[0]
if len(missing):
 from mathutils import kdtree
 tree=kdtree.KDTree(len(seed_ids))
 for n,index in enumerate(seed_ids):tree.insert(Vector(v[index]),n)
 tree.balance()
 for index in missing:_,n,_=tree.find(Vector(v[index]));owner[index]=seed_owner[n]
print('SURFACE GEODESIC BIND',len(seed_ids),'seed vertices;',len(missing),'disconnected detail vertices',flush=True)
# Continuous four-weight skin, retaining rigid anatomical foot/head features.
def smooth(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
groups={name:mesh.vertex_groups.new(name=name) for name in roles};batches={};wind=np.zeros(len(v),np.float32)
heat=[{names[int(label)]:1.0} for label in owner]
# Keep every connected distal foot surface on one anatomical claw.
parents=np.arange(len(v),dtype=np.int32)
def find(a):
 while parents[a]!=a:parents[a]=parents[parents[a]];a=int(parents[a])
 return a
edge_data=np.empty(len(mesh.data.edges)*2,np.int32);mesh.data.edges.foreach_get('vertices',edge_data);edge_data=edge_data.reshape((-1,2))
low=(v[:,2]<-.30)|((v[:,0]<-.70)&(v[:,2]<-.18))|((v[:,0]>-.10)&(v[:,0]<.40)&(v[:,2]<-.25))
for a,b in edge_data[low[edge_data[:,0]]&low[edge_data[:,1]]]:
 a=find(int(a));b=find(int(b))
 if a!=b:parents[b]=a
components={}
for i in np.where(low)[0]:components.setdefault(find(int(i)),[]).append(int(i))
foot_owner={}
for ids in components.values():
 center=v[ids].mean(axis=0);owner=min(limbs,key=lambda key:float(np.linalg.norm(limbs[key][2:].mean(axis=0)-center)))
 for i in ids:foot_owner[i]=owner
print('DISTAL FOOT COMPONENTS',[(len(ids),tuple(round(float(q),3) for q in v[ids].mean(axis=0)),foot_owner[ids[0]]) for ids in components.values() if len(ids)>100],flush=True)
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig;bpy.ops.object.mode_set(mode='EDIT')
attachments={}
for key in limbs:
 ids=[i for i,value in foot_owner.items() if value==key and body_owner[i]>=0]
 if ids:
  parent=names[int(np.bincount(body_owner[ids],minlength=len(names)).argmax())];name=f'{key[0]}_{key[1]}_0';arm.edit_bones[name].parent=arm.edit_bones[parent];attachments[name]=parent
bpy.ops.object.mode_set(mode='OBJECT');bpy.context.view_layer.update();print('SURFACE ATTACHMENTS',attachments,flush=True)
# The curled pose puts the muzzle close to the back. Use surface connectivity
# to distinguish the head from nearby torso bones, rather than 3D distance.
parents=np.arange(len(v),dtype=np.int32);high=(v[:,2]>.025)&(v[:,0]>-.60)&(v[:,0]<-.24)
for a,b in edge_data[high[edge_data[:,0]]&high[edge_data[:,1]]]:
 a=find(int(a));b=find(int(b))
 if a!=b:parents[b]=a
head_roots={find(int(i)) for i in np.where(high&(v[:,0]<-.35)&(v[:,2]>.21))[0]}
head_surface=np.zeros(len(v),bool)
for i in np.where(high)[0]:head_surface[i]=find(int(i)) in head_roots
for index,p in enumerate(v):
 dist=np.linalg.norm(joints-p,axis=1);near=int(dist.argmin());other=max(0,near-1) if near==32 or (near>0 and dist[near-1]<dist[near+1]) else min(32,near+1)
 pair=dist[[near,other]];weight=pair[::-1]/max(pair.sum(),1e-8);weights=heat[index] or {f'NativeSpine_{near:02d}':float(weight[0]),f'NativeSpine_{other:02d}':float(weight[1])}
 x,y,z=p
 def blend(values,factor):
  for name in list(weights):weights[name]*=1-factor
  for name,value in values.items():weights[name]=weights.get(name,0)+factor*value
 if head_surface[index]:blend({'Head':1},smooth(-.60,-.54,x)*smooth(.025,.045,z))
 jaw=smooth(.174,.145,z)*smooth(-.57,-.53,x)*smooth(-.27,-.31,x)*smooth(.015,.035,z)
 jaw*=weights.get('Head',0)
 if jaw:blend({'Jaw':1},jaw)
 mane=smooth(-.52,-.70,x)*smooth(.11,.18,z)*(1-smooth(.32,.37,z))
 if x<-.83:mane=max(mane,smooth(-.83,-.89,x)*smooth(-.07,.02,z))
 wind[index]=mane
 tail=smooth(-.14,-.02,z)*sum(weights.get(f'NativeSpine_{i:02d}',0) for i in [0,1])
 if tail:
  t=smooth(.06,.23,z);blend({'Tail_Plume_0':1-t,'Tail_Plume_1':t},tail)
 if z<-.14:
  kind='Fore' if x<-.35 else 'Hind';side=min(['L','R'],key=lambda side:float(np.linalg.norm(limbs[(kind,side)]-p,axis=1).min()))
  if index in foot_owner:kind,side=foot_owner[index]
  points=limbs[(kind,side)];d=np.linalg.norm(points-p,axis=1);closest=int(d.argmin());joint=min(2,closest)
  limb=smooth(.01,.05,float(dist.min()-d.min()))*smooth(-.13,-.22,z)*smooth(.035,.085,abs(y))
  limb=limb+(1-limb)*smooth(-.25,-.30,z)*(1-smooth(.10,.20,float(d.min())))
  if index in foot_owner:limb=1
  if kind=='Fore' and side=='R':a=smooth(-.17,-.24,z);b=smooth(-.24,-.30,z)
  elif kind=='Fore':a=smooth(-.19,-.29,z);b=smooth(-.29,-.37,z)
  else:a=smooth(-.17,-.25,z);b=smooth(-.25,-.335,z)
  if index not in foot_owner:limb=0
  if limb:blend({f'{kind}_{side}_0':1-a,f'{kind}_{side}_1':a*(1-b),f'{kind}_{side}_2':a*b},limb)
 strongest=sorted(weights.items(),key=lambda t:t[1],reverse=True)[:4];total=sum(w for _,w in strongest)
 for name,w in strongest:
  if w/total>.0001:batches.setdefault((name,round(w/total,3)),[]).append(index)
# Smooth skin fields on a topology-preserving low-resolution copy. This gives
# broad organic joint transitions without hundreds of dense-mesh iterations.
for (name,weight),ids in batches.items():groups[name].add(ids,weight,'REPLACE')
proxy=mesh.copy();proxy.data=mesh.data.copy();proxy.name='Weight_Field_LOD';bpy.context.collection.objects.link(proxy)
bpy.ops.object.select_all(action='DESELECT');proxy.select_set(True);bpy.context.view_layer.objects.active=proxy
dec=proxy.modifiers.new('Weight-field resolution','DECIMATE');dec.ratio=24000/len(mesh.data.polygons);dec.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier=dec.name)
count=len(proxy.data.vertices);names=list(roles);lookup={name:i for i,name in enumerate(names)};dense=np.zeros((count,len(names)),np.float32)
for vertex in proxy.data.vertices:
 for group in vertex.groups:
  name=proxy.vertex_groups[group.group].name
  if name in lookup:dense[vertex.index,lookup[name]]=group.weight
edge=np.empty(len(proxy.data.edges)*2,np.int32);proxy.data.edges.foreach_get('vertices',edge);edge=edge.reshape((-1,2));a,b=edge.T
degree=np.bincount(edge.ravel(),minlength=count).astype(np.float32)
coords=np.array([vertex.co[:] for vertex in proxy.data.vertices]);fixed=(dense[:,lookup['Head']]>.97)&(coords[:,2]>.17)
for name in names:
 if name.endswith('_2'):fixed|=(dense[:,lookup[name]]>.97)&(coords[:,2]<-.335)
for _ in range(40):
 sums=dense.copy();np.add.at(sums,a,dense[b]);np.add.at(sums,b,dense[a]);blur=sums/(degree[:,None]+1);blur[fixed]=dense[fixed];dense=.20*dense+.80*blur
for group in proxy.vertex_groups:group.remove(list(range(count)))
for bone_index,name in enumerate(names):
 group=proxy.vertex_groups.get(name) or proxy.vertex_groups.new(name=name);values={}
 for index in np.where(dense[:,bone_index]>.0001)[0]:values.setdefault(round(float(dense[index,bone_index]),4),[]).append(int(index))
 for weight,ids in values.items():group.add(ids,weight,'REPLACE')
bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True);bpy.context.view_layer.objects.active=mesh
transfer=mesh.modifiers.new('Smooth anatomical weight fields','DATA_TRANSFER');transfer.object=proxy;transfer.use_vert_data=True;transfer.data_types_verts={'VGROUP_WEIGHTS'};transfer.vert_mapping='POLYINTERP_NEAREST';transfer.layers_vgroup_select_src='ALL';transfer.layers_vgroup_select_dst='NAME';bpy.ops.object.modifier_apply(modifier=transfer.name)
assigned={};unweighted=0
families=[['Head','Jaw'],['Tail_Plume_0','Tail_Plume_1']]+[[f'{kind}_{side}_{i}' for i in range(3)] for kind,side in limbs]
attachments=[32,0]+[int(arm.bones[family[0]].parent.name.rsplit('_',1)[1]) for family in families[2:]]
fields=np.zeros((len(v),1+2*len(families)),np.float32)
for vertex in mesh.data.vertices:
 field={mesh.vertex_groups[g.group].name:float(g.weight) for g in vertex.groups}
 mass=max(sum(field.values()),1e-8);totals=[sum(field.get(name,0) for name in family) for family in families]
 fields[vertex.index,0]=(sum(i*field.get(f'NativeSpine_{i:02d}',0) for i in range(33))+sum(t*a for t,a in zip(totals,attachments)))/mass
 for i,family in enumerate(families):
  fields[vertex.index,1+i*2]=totals[i]/mass
  fields[vertex.index,2+i*2]=sum(k*field.get(name,0) for k,name in enumerate(family))/mass
# Smooth the transferred scalar coordinates on the detailed topology too: nearest
# surface transfer can otherwise jump between adjacent sides of a thin scale.
a,b=edge_data.T;degree=np.bincount(edge_data.ravel(),minlength=len(v)).astype(np.float32)
for _ in range(24):
 sums=fields.copy();np.add.at(sums,a,fields[b]);np.add.at(sums,b,fields[a]);fields=.3*fields+.7*sums/(degree[:,None]+1)
for vertex in mesh.data.vertices:
 # Four-weight truncation makes discontinuities when distant joints trade rank.
 # Collapse the continuous field to adjacent spine and feature coordinates first.
 values=fields[vertex.index];totals=list(values[1::2]);mass=1
 coordinate=max(0,min(32,float(values[0])));lo=min(31,int(coordinate));fraction=coordinate-lo
 chosen=max(range(len(totals)),key=lambda i:totals[i]);other=max(t for i,t in enumerate(totals) if i!=chosen)
 strength=smooth(.10,.85,(totals[chosen]-other)/max(mass,1e-8))
 active=[(f'NativeSpine_{lo:02d}',(1-fraction)*(1-strength)),(f'NativeSpine_{lo+1:02d}',fraction*(1-strength))]
 if strength:
  family=families[chosen];position=float(values[2+chosen*2])/max(totals[chosen],1e-8)
  index=min(len(family)-2,int(position));part=position-index
  active.extend([(family[index],strength*(1-part)),(family[index+1],strength*part)])
 active=[(name,weight) for name,weight in active if weight>.00001]
 if not active:unweighted+=1;active=[('NativeSpine_00',1)]
 total=sum(weight for _,weight in active)
 for name,weight in active:assigned.setdefault((name,round(weight/total,3)),[]).append(vertex.index)
assert unweighted==0,('Missing weight transfer',unweighted)
for group in mesh.vertex_groups:group.remove(list(range(len(v))))
groups={name:mesh.vertex_groups.get(name) or mesh.vertex_groups.new(name=name) for name in names}
for (name,weight),ids in assigned.items():groups[name].add(ids,weight,'REPLACE')
bpy.data.objects.remove(proxy,do_unlink=True);print('MULTISCALE WEIGHT TRANSFER',count,'proxy vertices; all detailed vertices bound',flush=True)
mesh.parent=rig;mod=mesh.modifiers.new('Native anatomical rig','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=True
# Blendshapes add soft hair follow-through before skinning. Each vertex retains
# its own anatomical parent, so the breeze cannot pull skin from a distant joint.
mesh.shape_key_add(name='Basis');breeze=[]
for sign,side in [(-1,'L'),(1,'R')]:
 key=mesh.shape_key_add(name='Mane_Breeze_'+side);key.slider_min=-1;key.slider_max=1
 influence=wind*(.5+.5*np.tanh(sign*v[:,1]/.025));delta=np.zeros_like(v);delta[:,1]=sign*.0015*influence;delta[:,2]=.005*influence
 key.data.foreach_set('co',(v+delta).ravel());breeze.append(key)
for eye in eyes:
 side=eye.name.rsplit('_',1)[-1];group=eye.vertex_groups.new(name='Eye_'+side);group.add(list(range(len(eye.data.vertices))),1,'REPLACE');eye.parent=rig;mod=eye.modifiers.new('Eye blink rig','ARMATURE');mod.object=rig
for whisker in whiskers:
 side=whisker.name.rsplit('_',1)[-1];groups=[whisker.vertex_groups.new(name=f'Whisker_{side}_{i}') for i in range(4)]
 for vertex,value in zip(whisker.data.vertices,whisker.data.attributes['Whisker_U'].data):
  coordinate=max(0,min(3,value.value*4-.5));index=min(2,int(coordinate));part=coordinate-index
  groups[index].add([vertex.index],1-part,'REPLACE');groups[index+1].add([vertex.index],part,'REPLACE')
 whisker.parent=rig;mod=whisker.modifiers.new('Skull anchored whisker follow-through','ARMATURE');mod.object=rig
for p in rig.pose.bones:p.rotation_mode='QUATERNION'
s=bpy.context.scene;s.render.fps=30;s.frame_start=1;s.frame_end=226
for frame in range(1,227,3):
 t=(frame-1)/30;phase=t/7.5*math.pi*2
 for name,p in rig.pose.bones.items():
  info=roles[name];role=info['role'];angle=0
  if role=='body':angle=.0025*math.sin(phase*2-info['index']*.22)
  elif role=='head':angle=.025*math.sin(phase*2-.6)
  elif role=='jaw':angle=.012*(.5+.5*math.sin(phase*2-1))
  elif role=='mane':angle=.015*math.sin(phase*2-info['lag'])
  elif role=='tail':angle=.055*math.sin(phase*2-info['lag'])
  elif role=='whisker':angle=(.008 if info['joint']==0 else .035)*math.sin(phase*2-info['lag'])
  elif role=='limb':angle=[.07,-.10,.045][info['joint']]*math.sin(phase*2-info['lag']-info['joint']*.6)
  elif role=='eye':
   blink=math.exp(-((t-2.6)/.075)**2)+math.exp(-((t-6.1)/.075)**2);p.scale=(1,max(.08,1-.92*blink),1);p.keyframe_insert(data_path='scale',frame=frame,group=name);continue
  elif role=='root':
   p.location=(0,0,.004*math.sin(phase*2));p.scale=(1,1+.006*math.sin(phase*2),1);p.keyframe_insert(data_path='location',frame=frame,group=name);p.keyframe_insert(data_path='scale',frame=frame,group=name);continue
  axis=p.bone.matrix_local.to_3x3().inverted()@Vector((0,1,0));p.rotation_quaternion=Quaternion(axis.normalized(),angle);p.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=name)
rig.animation_data.action.name='Crimson_Living_Pose'
for frame in range(1,227,3):
 phase=(frame-1)/30/7.5*math.pi*2
 for i,key in enumerate(breeze):key.value=math.sin(phase*2-i*.9);key.keyframe_insert(data_path='value',frame=frame)
mesh.data.shape_keys.animation_data.action.name='Crimson_Mane_Breeze';s.frame_set(1)
bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True);rig.select_set(True)
for eye in eyes:eye.select_set(True)
for whisker in whiskers:whisker.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=os.path.abspath('tmp/crimson-native-rig-raw.glb'),export_format='GLB',use_selection=True,export_skins=True,export_animations=True,export_animation_mode='ACTIONS',export_extras=True,export_force_sampling=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/crimson-refined-rigged.blend'))
print('NATIVE RIG COMPLETE',len(arm.bones),'bones',flush=True)
