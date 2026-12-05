import bpy,bmesh,math,os,json,sys,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from dragon_detail_mesh import specifications,cubic,build_details,build_mouth
tails,whiskers=specifications()
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('public/models/ryu-original.glb'))
mesh=next(o for o in bpy.context.scene.objects if o.type=='MESH')
bpy.context.view_layer.objects.active=mesh;mesh.select_set(True)
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
mesh.name='Ryu_Source_Mesh'
# Split and close the source's fused inner feet before assigning independent limbs.
bm=bmesh.new();bm.from_mesh(mesh.data);before=len(bm.faces)
bmesh.ops.remove_doubles(bm,verts=[v for v in bm.verts if v.co.z<-.115],dist=.0000005)
for x in [-.002,.002]:
 geom=[v for v in bm.verts if v.co.z<-.115]+[e for e in bm.edges if all(v.co.z<-.115 for v in e.verts)]+[f for f in bm.faces if all(v.co.z<-.115 for v in f.verts)]
 bmesh.ops.bisect_plane(bm,geom=geom,dist=.0000001,plane_co=Vector((x,0,0)),plane_no=Vector((1,0,0)),clear_outer=False,clear_inner=False)
faces=[f for f in bm.faces if f.calc_center_median().z<-.13 and abs(f.calc_center_median().x)<.001999]
print('DELETE MIDLINE FACES',len(faces),flush=True);bmesh.ops.delete(bm,geom=faces,context='FACES')
edges=[e for e in bm.edges if e.is_boundary and all(v.co.z<-.13 and abs(abs(v.co.x)-.002)<.000002 for v in e.verts)]
print('CUT BOUNDARIES',len(edges),flush=True)
cap=bpy.data.materials.new('Ryu_Inner_Foot_Skin');cap.diffuse_color=(.25,.008,.012,1);cap.use_nodes=True;cap.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.25,.008,.012,1);cap.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.52;mesh.data.materials.append(cap)
filled=bmesh.ops.holes_fill(bm,edges=edges,sides=0)['faces']
for f in filled:f.material_index=len(mesh.data.materials)-1
bmesh.ops.triangulate(bm,faces=list(bm.faces));bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh.data);bm.free();print('AFTER',len(mesh.data.polygons),'CAPS',len(filled),flush=True)

# Replace the stock paper-thin tail fan with closed, individually skinned locks.
bm=bmesh.new();bm.from_mesh(mesh.data)
bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.0000001,plane_co=(0,.675,0),plane_no=(0,1,0),clear_outer=True,clear_inner=False)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
# Remove cut-off crest fragments that are no longer connected to the tail skin.
bmesh.ops.remove_doubles(bm,verts=[v for v in bm.verts if v.co.y>.58],dist=.0000005)
visited=set(v for v in bm.verts if .58<v.co.y<.59);pending=list(visited)
while pending:
 v=pending.pop()
 for edge in v.link_edges:
  other=edge.other_vert(v)
  if other.co.y>.58 and other not in visited:visited.add(other);pending.append(other)
loose=[v for v in bm.verts if v.co.y>.59 and v not in visited]
print('DETACHED TAIL FRAGMENT VERTICES',len(loose),flush=True)
bmesh.ops.delete(bm,geom=loose,context='VERTS')
for f in bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary and all(v.co.y>.55 for v in e.verts)],sides=0)['faces']:f.material_index=1
bmesh.ops.triangulate(bm,faces=list(bm.faces));bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh.data);bm.free()
print('RETAINED SOURCE TRIANGLES',len(mesh.data.polygons),flush=True)

# Remove the malformed original open mandible; replace it with a rigid hinged mesh.
bm=bmesh.new();bm.from_mesh(mesh.data)
region=[v for v in bm.verts if v.co.y<-.775]+[e for e in bm.edges if all(v.co.y<-.775 for v in e.verts)]+[f for f in bm.faces if all(v.co.y<-.775 for v in f.verts)]
bmesh.ops.bisect_plane(bm,geom=region,dist=.0000001,plane_co=(0,0,.095),plane_no=(0,0,1),clear_inner=True,clear_outer=False)
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
for f in bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary and all(v.co.y<-.77 for v in e.verts)],sides=0)['faces']:f.material_index=1
bmesh.ops.triangulate(bm,faces=list(bm.faces));bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh.data);bm.free()
print('CLEAN MOUTH SOURCE TRIANGLES',len(mesh.data.polygons),flush=True)

# Repair the source's duplicated painted irises using a separate colour UV layer.
# Normals and roughness retain the original UVs; the original image bytes are unchanged.
raw=np.empty(len(mesh.data.vertices)*3,dtype=np.float32);mesh.data.vertices.foreach_get('co',raw);raw=raw.reshape((-1,3))
g=np.column_stack((raw[:,0],raw[:,2],-raw[:,1]));lv=np.empty(len(mesh.data.loops),dtype=np.int32);mesh.data.loops.foreach_get('vertex_index',lv)
original_uv=mesh.data.uv_layers.active;col_uv=mesh.data.uv_layers.new(name='EyeColorUV',do_init=True)
u=np.empty(len(lv)*2,dtype=np.float32);original_uv.data.foreach_get('uv',u);u=u.reshape((-1,2));lc=g[lv];fc=lc.reshape((-1,3,3)).mean(axis=1)
for side,skin in [(-1,(.0505537055,.9734772444)),(1,(.0252890401,.9905816913))]:
 e=((fc[:,2]-.894)/.032)**2+((fc[:,1]-.124)/.022)**2;mask=np.repeat((fc[:,0]*side>.009)&(e<1.2),3)
 u[mask,0]=skin[0];u[mask,1]=skin[1]
col_uv.data.foreach_set('uv',u.ravel());mesh.data.uv_layers.active=original_uv
mat=mesh.data.materials[0];nodes=mat.node_tree.nodes;links=mat.node_tree.links
tex=next(n for n in nodes if n.type=='TEX_IMAGE' and n.image.name=='Image_0');oldmap=tex.inputs['Vector'].links[0].from_node
mapping=nodes.new('ShaderNodeMapping');mapping.vector_type=oldmap.vector_type
for dst,src in zip(mapping.inputs,oldmap.inputs):
 if hasattr(src,'default_value'):dst.default_value=src.default_value
uvnode=nodes.new('ShaderNodeUVMap');uvnode.uv_map='EyeColorUV';links.new(uvnode.outputs['UV'],mapping.inputs['Vector']);links.new(mapping.outputs['Vector'],tex.inputs['Vector'])
# Slightly shorten only the low rear mane; upper horns and the face are protected.
def clip_smooth(a,b,x):
 t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
trim=clip_smooth(.72,.58,g[:,2])*clip_smooth(.03,.075,g[:,1])*(1-clip_smooth(.16,.185,g[:,1]))*((np.abs(g[:,0])>.04)|(g[:,1]>.10))
g[:,2]+=trim*(.76-g[:,2])*.12
raw[:,1]=-g[:,2];mesh.data.vertices.foreach_set('co',raw.ravel())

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
for side,x in [('L',-.0365),('R',.0365)]:bone('Eye_'+side,(x,.123,.885),(x,.133,.885),'Head',role='eye')
bone('Jaw',(0,.084,.797),(0,.057,.930),'Head',role='jaw')
bone('Tail_Fan',(0,-.024,-.665),(0,-.009,-.845),parent_at(-.665),role='tail')
for side,sign in [('L',-1),('R',1)]:
 points=[(sign*.045,.10,.74),(sign*.065,.13,.66),(sign*.08,.13,.58),(sign*.09,.12,.52)]
 for j in range(3):bone(f'Mane_{side}_{j}',points[j],points[j+1],'Head' if j==0 else f'Mane_{side}_{j-1}',role='mane',side=side,segment=j)
for spec in tails+whiskers:
 for j in range(spec['joints']):
  bone(spec['name']+f'_{j}',tuple(cubic(spec['points'],j/spec['joints'])),tuple(cubic(spec['points'],(j+1)/spec['joints'])),('Tail_Fan' if spec in tails else 'Head') if j==0 else spec['name']+f'_{j-1}',role='tail_lock' if spec in tails else 'whisker',segment=j,index=spec.get('index',0),side=spec.get('side','L'))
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
 # Continuous anatomical blends: hard region switches stretched thin source locks.
 u=max(0,min(32,(z-zs[0])/(zs[-1]-zs[0])*32));a=min(31,int(u));f=u-a
 weights['Spine_%02d'%a]=1-f;weights['Spine_%02d'%(a+1)]=f
 skull=max(smooth(.58,.64,z),smooth(.53,.60,z)*smooth(.085,.13,y))
 if skull>0:
  weights={n:w*(1-skull) for n,w in weights.items()};weights['Head']=skull
 tail=smooth(-.59,-.67,z)
 if tail>0:
  weights={n:w*(1-tail) for n,w in weights.items()};weights['Tail_Fan']=tail
 loose=smooth(.53,.58,z)*smooth(.76,.60,z)*smooth(.035,.085,y)*(1-smooth(.15,.19,y))*smooth(.035,.06,abs(x))
 if loose>0:
  weights={n:w*(1-loose) for n,w in weights.items()}
  u=max(0,min(2,(.74-z)/.16*2));j=min(1,int(u));f=u-j;side='L' if x<0 else 'R'
  weights[f'Mane_{side}_{j}']=loose*(1-f);weights[f'Mane_{side}_{j+1}']=loose*f
 if -.18<z<.67 and y<-.045:
  kind='Fore' if z>.25 else 'Hind';side='L' if x<0 else 'R'
  anchor=.54 if kind=='Fore' else -.015
  window=1-smooth(.08,.15,abs(z-anchor))
  side_mask=max(smooth(.03,.07,abs(x)),smooth(-.09,-.13,y))
  base=smooth(-.045,-.09,y)*window*side_mask
  limb=base+(1-base)*smooth(-.085,-.115,y)
  if y>-.12:a,b,f=f'{kind}_{side}_Upper',f'{kind}_{side}_Lower',smooth(-.08,-.14,y)
  else:a,b,f=f'{kind}_{side}_Lower',f'{kind}_{side}_Claw',smooth(-.17,-.205,y)
  weights={n:w*(1-limb) for n,w in weights.items()};weights[a]=weights.get(a,0)+limb*(1-f);weights[b]=weights.get(b,0)+limb*f
 # Keep the four strongest weights, normalize after pruning.
 weights=sorted(weights.items(),key=lambda q:q[1],reverse=True)[:4];total=sum(w for _,w in weights)
 for n,w in weights:add(i,n,w/total)
for (name,weight),indices in batches.items():groups[name].add(indices,weight,'REPLACE')
mesh.parent=rig;mod=mesh.modifiers.new('Ryu skeletal deformation','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=True
# Exactly one inset eye and vertical pupil per side, with a small upper lid.
def material(name,color,rough):
 m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*color,1);b.inputs['Roughness'].default_value=rough;return m
amber=material('Ryu_Amber_Eye',(.52,.22,.018),.26);black=material('Ryu_Slit_Pupil',(.003,.001,.001),.32);lidmat=material('Ryu_Red_Eyelid',(.24,.008,.012),.5)
details=[]
for side,sign in [('L',-1),('R',1)]:
 for name,loc,scale,mat in [('Eye',(sign*.0365,.123,.885),(.008,.0048,.012),amber),('Pupil',(sign*.0444,.123,.887),(.001,.0036,.0016),black)]:
  bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=12,location=V(*loc));eye=bpy.context.object;eye.name=name+'_'+side;eye.scale=(scale[0],scale[2],scale[1]);eye.data.materials.append(mat)
  bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
  for poly in eye.data.polygons:poly.use_smooth=True
  group=eye.vertex_groups.new(name='Eye_'+side);group.add(list(range(len(eye.data.vertices))),1,'REPLACE');details.append(eye)
 curve=bpy.data.curves.new('Upper_Lid_'+side,'CURVE');curve.dimensions='3D';curve.bevel_depth=.0015;curve.bevel_resolution=2
 spline=curve.splines.new('BEZIER');spline.bezier_points.add(3)
 for point,(z,y) in zip(spline.bezier_points,[(.872,.125),(.880,.129),(.890,.127),(.898,.122)]):point.co=V(sign*.044,y,z);point.handle_left_type='AUTO';point.handle_right_type='AUTO'
 lid=bpy.data.objects.new('Upper_Lid_'+side,curve);bpy.context.collection.objects.link(lid);lid.data.materials.append(lidmat);bpy.ops.object.select_all(action='DESELECT');lid.select_set(True);bpy.context.view_layer.objects.active=lid;bpy.ops.object.convert(target='MESH');lid=bpy.context.object;group=lid.vertex_groups.new(name='Head');group.add(list(range(len(lid.data.vertices))),1,'REPLACE');details.append(lid)
details+=build_details(tails,whiskers)+build_mouth()
for obj in [mesh]+details:
 if not obj.data.color_attributes.get('RyuLockColor'):
  col=obj.data.color_attributes.new(name='RyuLockColor',type='FLOAT_COLOR',domain='POINT');col.data.foreach_set('color',[1.,1.,1.,1.]*len(obj.data.vertices))
bpy.ops.object.select_all(action='DESELECT');mesh.select_set(True)
for detail in details:detail.select_set(True)
bpy.context.view_layer.objects.active=mesh;bpy.ops.object.join()
mesh.data.validate(verbose=True,clean_customdata=False)
mesh.data.update()

# Authored idle/flight cycle. Spine transforms are driven by the website's path,
# while head, jaw, tail and all limb joints retain this animation.
scene=bpy.context.scene;scene.render.fps=30;scene.frame_start=1;scene.frame_end=226
for p in rig.pose.bones:p.rotation_mode='XYZ'
for frame in range(1,227,3):
 t=(frame-1)/30;phase=2*math.pi*t/7.5
 for name,p in rig.pose.bones.items():
  role=meta[name]['role'];p.rotation_euler=(0,0,0)
  if role=='head':p.rotation_euler.x=.075*math.sin(phase*2);p.rotation_euler.y=.045*math.sin(phase)
  elif role=='jaw':
   roar=smooth(1.2,1.8,t)*(1-smooth(3,3.6,t));p.rotation_euler.x=.12*roar+.008*math.sin(phase*2)
  elif role=='tail':p.rotation_euler.x=.12*math.sin(phase*2);p.rotation_euler.z=.16*math.sin(phase*2+.8)
  elif role in ('limb','claw'):
   fore=meta[name]['pair']=='Fore';right=meta[name]['side']=='R'
   theta=phase*2+(0 if fore else 2.3)+(1.1 if right else 0)
   if name.endswith('Upper'):p.rotation_euler.x=(.22 if fore else .16)*math.sin(theta)+.025*math.sin(theta*2+.4)
   elif name.endswith('Lower'):p.rotation_euler.x=-(.32 if fore else .24)*math.sin(theta-.8)-.07
   else:p.rotation_euler.x=(.16 if fore else .13)*math.sin(theta-1.35)+.05
   p.rotation_euler.z=(1 if right else -1)*.035*math.sin(theta-.6)
  elif role=='mane':
   j=meta[name]['segment'];lag=j*.55+(0 if meta[name]['side']=='L' else .6);amp=.025+j*.018
   p.rotation_euler.x=amp*math.sin(phase*2-lag-.6);p.rotation_euler.z=amp*.7*math.sin(phase*3-lag)
  elif role in ('tail_lock','whisker'):
   j=meta[name]['segment'];lag=j*.55+meta[name]['index']*.25+(0 if meta[name]['side']=='L' else .7)
   amp=(.018+j*.018) if role=='tail_lock' else (.008+j*.013)
   p.rotation_euler.x=amp*math.sin(phase*2-lag);p.rotation_euler.z=amp*.7*math.sin(phase*3-lag-.5)

  elif role=='eye':
   blink=math.exp(-((t-2.6)/.07)**2)+math.exp(-((t-6.15)/.07)**2);p.scale=(1,max(.06,1-.94*blink),1);p.keyframe_insert(data_path='scale',frame=frame,group=name)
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
