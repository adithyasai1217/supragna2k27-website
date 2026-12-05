import bpy,math,os,json,numpy as np
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('public/models/ryu-original.glb'))
mesh=next(o for o in bpy.context.scene.objects if o.type=='MESH')
bpy.context.view_layer.objects.active=mesh;mesh.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
mesh.name='Ryu_Source_Mesh'
# Coordinates below use the source GLB's Y-up space; Blender uses Z-up.
def V(x,y,z):return Vector((x,-z,y))
bpy.ops.object.armature_add(enter_editmode=True)
rig=bpy.context.object;rig.name='Ryu_Flight_Rig';rig.show_in_front=True
arm=rig.data;arm.name='Ryu_Skeleton';arm.edit_bones.remove(arm.edit_bones[0])
meta={}
def bone(name,head,tail,parent=None,role='detail',**props):
 b=arm.edit_bones.new(name);b.head=V(*head);b.tail=V(*tail)
 if parent:b.parent=arm.edit_bones[parent]
 meta[name]=dict(role=role,**props);return name
bone('Root',(0,0,0),(0,.08,0),role='root')
zs=np.linspace(-.949386,.64,33)
for i,z in enumerate(zs):
 bone('Spine_%02d'%i,(0,0,float(z)),(0,0,float(z)+.048),'Spine_%02d'%(i-1) if i else 'Root',role='spine',restZ=float(z))
def parent_at(z):return 'Spine_%02d'%int(np.argmin(abs(zs-z)))
bone('Head',(0,0,.64),(0,.09,.94),'Spine_32',role='head')
bone('Jaw',(0,.065,.72),(0,.015,.93),'Head',role='jaw')
bone('Tail_Fan',(0,0,-.76),(0,.015,-.94),parent_at(-.76),role='tail')
for kind,z in [('Fore',.54),('Hind',-.015)]:
 for side,x in [('L',-.085),('R',.085)]:
  upper=f'{kind}_{side}_Upper';lower=f'{kind}_{side}_Lower';claw=f'{kind}_{side}_Claw'
  bone(upper,(x,-.035,z),(x*1.30,-.12,z-.025),parent_at(z),role='limb',pair=kind,side=side)
  bone(lower,(x*1.30,-.12,z-.025),(x*1.32,-.205,z+.005),upper,role='limb',pair=kind,side=side)
  bone(claw,(x*1.32,-.205,z+.005),(x*1.32,-.24,z+.065),lower,role='claw',pair=kind,side=side)
bpy.ops.object.mode_set(mode='OBJECT')
for name,props in meta.items():
 for k,v in props.items():arm.bones[name][k]=v
# Four-weight analytic skinning: a continuous spine, rigid skull, articulated limbs.
coords=np.empty(len(mesh.data.vertices)*3,dtype=np.float32);mesh.data.vertices.foreach_get('co',coords)
coords=coords.reshape((-1,3));gltf=np.column_stack((coords[:,0],coords[:,2],-coords[:,1]))
groups={n:mesh.vertex_groups.new(name=n) for n in meta if n!='Root'}
batches={}
def add(idx,name,weight):
 if weight>.0001:
  w=round(float(weight),3);batches.setdefault((name,w),[]).append(idx)
def smooth(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
for i,(x,y,z) in enumerate(gltf):
 weights={}
 if z<-.76:weights['Tail_Fan']=1
 elif z>=.64 or (z>.55 and y>.10):weights['Head']=1
 else:
  u=max(0,min(32,(z-zs[0])/(zs[-1]-zs[0])*32));a=min(31,int(u));f=u-a
  weights['Spine_%02d'%a]=1-f;weights['Spine_%02d'%(a+1)]=f
 # Rigid lower-jaw teeth and tip, blended back to the hinge.
 if z>.74 and y<.066 and z<.953:
  jaw=smooth(.74,.82,z)*(1-smooth(.05,.066,y))
  weights={n:w*(1-jaw) for n,w in weights.items()};weights['Jaw']=jaw
 if -.18<z<.67 and y<-.045:
  kind='Fore' if z>.25 else 'Hind';side='L' if x<0 else 'R'
  anchor=.54 if kind=='Fore' else -.015
  window=1-smooth(.08,.15,abs(z-anchor))
  side_mask=max(smooth(.03,.07,abs(x)),smooth(-.09,-.13,y))
  limb=smooth(-.045,-.09,y)*window*side_mask
  if y>-.12:a,b,f=f'{kind}_{side}_Upper',f'{kind}_{side}_Lower',smooth(-.08,-.14,y)
  else:a,b,f=f'{kind}_{side}_Lower',f'{kind}_{side}_Claw',smooth(-.17,-.22,y)
  weights={n:w*(1-limb) for n,w in weights.items()};weights[a]=weights.get(a,0)+limb*(1-f);weights[b]=weights.get(b,0)+limb*f
 # Keep the four strongest weights, normalize after pruning.
 weights=sorted(weights.items(),key=lambda q:q[1],reverse=True)[:4];total=sum(w for _,w in weights)
 for n,w in weights:add(i,n,w/total)
for (name,weight),indices in batches.items():groups[name].add(indices,weight,'REPLACE')
mesh.parent=rig;mod=mesh.modifiers.new('Ryu skeletal deformation','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=True
# Authored idle/flight cycle. Spine transforms are driven by the website's path,
# while head, jaw, tail and all limb joints retain this animation.
scene=bpy.context.scene;scene.render.fps=30;scene.frame_start=1;scene.frame_end=226
for p in rig.pose.bones:p.rotation_mode='XYZ'
for frame in range(1,227,3):
 t=(frame-1)/30;phase=2*math.pi*t/7.5
 for name,p in rig.pose.bones.items():
  role=meta[name]['role'];p.rotation_euler=(0,0,0)
  if role=='head':p.rotation_euler.x=.025*math.sin(phase*2);p.rotation_euler.y=.018*math.sin(phase)
  elif role=='jaw':
   roar=smooth(1.2,1.8,t)*(1-smooth(3,3.6,t));p.rotation_euler.x=.075*roar+.012*math.sin(phase*2)
  elif role=='tail':p.rotation_euler.x=.045*math.sin(phase*2);p.rotation_euler.z=.055*math.sin(phase*2+.8)
  elif role in ('limb','claw'):
   offset=(0 if meta[name]['pair']=='Fore' else math.pi)+(0 if meta[name]['side']=='L' else math.pi*.65)
   wave=math.sin(phase*2+offset)
   p.rotation_euler.x=(.13 if name.endswith('Upper') else .18 if name.endswith('Lower') else .09)*wave
   p.rotation_euler.z=.035*math.cos(phase*2+offset)
  elif role=='spine':p.rotation_euler.x=.018*math.sin(phase*2+meta[name]['restZ']*4)
  else:continue
  p.keyframe_insert(data_path='rotation_euler',frame=frame,group=name)
rig.animation_data.action.name='Ryu_Living_Flight'
scene.frame_set(1)
# Preserve a complete editable master; only mesh+armature go into the web asset.
bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True);rig.select_set(True);bpy.context.view_layer.objects.active=rig
os.makedirs('art',exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/ryu-rigged.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.abspath('tmp/ryu-rigged-raw.glb'),export_format='GLB',use_selection=True,export_skins=True,export_animations=True,export_animation_mode='ACTIONS',export_image_format='WEBP',export_image_quality=100,export_extras=True,export_yup=True,export_force_sampling=True,export_all_influences=False)
print('RIG COMPLETE',len(arm.bones),'bones',len(mesh.data.vertices),'vertices')
