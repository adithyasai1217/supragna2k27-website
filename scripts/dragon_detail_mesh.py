"""Blender modelling helpers for the dragon's head and tail details."""
import bpy, math
from mathutils import Vector

def V(p): return Vector((p[0],-p[2],p[1]))
def cubic(points,t):
 a,b,c,d=[Vector(p) for p in points];q=1-t
 return a*q*q*q+b*3*q*q*t+c*3*q*t*t+d*t*t*t

def specifications():
 tails=[]
 for k in range(12):
  angle=-math.pi*.88+k/11*math.pi*1.76
  x,y=math.sin(angle),math.cos(angle)
  length=.22+.055*(.5+.5*math.cos(k*1.9));spread=.075+.025*(.5+.5*math.sin(k*1.3))
  points=[(x*.018,.005+y*.014,-.775),(x*.025,.01+y*.025,-.835),(x*spread*.85,.04+y*spread,-.775-length),(x*spread,.085+y*spread*.6,-.775-length*.65)]
  points=[(a,b-.03,c+.09) for a,b,c in points]
  tails.append(dict(name=f'TailLock_{k:02d}',points=points,width=.011+.006*(.5+.5*math.cos(k*1.6)),red=k%3==0,radial=(x,y,0),joints=4,index=k))
 whiskers=[]
 for side,sign in [('L',-1),('R',1)]:
  points=[(sign*.026,.094,.936),(sign*.085,.08,.985),(sign*.15,.15,.92),(sign*.115,.115,.74)]
  whiskers.append(dict(name='Whisker_'+side,points=points,width=.0024,red=False,radial=(1,0,0),joints=5,side=side))
 return tails,whiskers

def material(name,color,rough=.42,metal=.08,vertex=False):
 m=bpy.data.materials.new(name);m.use_nodes=True
 bsdf=m.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(*color,1);bsdf.inputs['Roughness'].default_value=rough;bsdf.inputs['Metallic'].default_value=metal
 if vertex:
  col=m.node_tree.nodes.new('ShaderNodeVertexColor');col.layer_name='RyuLockColor';m.node_tree.links.new(col.outputs['Color'],bsdf.inputs['Base Color'])
 return m

def skin(mesh,groups):
 for name,entries in groups.items():
  group=mesh.vertex_groups.new(name=name)
  for index,weight in entries:group.add([index],float(weight),'REPLACE')

def sweep(spec,mat,palette,thickness=.35,steps=48,radial=12,bone_names=None):
 points=spec['points'];width=spec['width'];vertices=[];faces=[];params=[];colors=[]
 for i in range(steps+1):
  t=i/steps;p=cubic(points,t);tangent=(cubic(points,min(1,t+.001))-cubic(points,max(0,t-.001))).normalized()
  normal=Vector(spec['radial']);normal-=tangent*normal.dot(tangent)
  if normal.length<.0001:normal=Vector((0,1,0))-tangent*tangent.y
  normal.normalize();side=tangent.cross(normal).normalized()
  if spec['name'].startswith('Whisker'):radius=width*(1-t)**.85+.00016
  else:radius=width*(.24+.92*math.sin(math.pi*t)**.65)*(1-t)**.65+.00015
  for j in range(radial):
   angle=j/radial*math.pi*2
   pos=p+normal*(math.cos(angle)*radius)+side*(math.sin(angle)*radius*thickness)
   vertices.append(V(pos));params.append(t)
   root,tip=palette;shade=.91+.09*math.cos(angle*2)
   colors.append(tuple((a+(b-a)*t)*shade for a,b in zip(root,tip))+(1,))
 for i in range(steps):
  for j in range(radial):
   a=i*radial+j;b=i*radial+(j+1)%radial;c=(i+1)*radial+(j+1)%radial;d=(i+1)*radial+j
   faces.append((a,b,c,d))
 for end in [0,steps]:
  center=len(vertices);vertices.append(V(cubic(points,end/steps)));params.append(end/steps);colors.append(tuple(palette[0 if end==0 else 1])+(1,))
  for j in range(radial):
   a=end*radial+j;b=end*radial+(j+1)%radial
   faces.append((center,b,a) if end==0 else (center,a,b))
 data=bpy.data.meshes.new(spec['name']);data.from_pydata(vertices,[],faces);data.materials.append(mat);data.update()
 obj=bpy.data.objects.new(spec['name'],data);bpy.context.collection.objects.link(obj)
 for face in data.polygons:face.use_smooth=True
 color=data.color_attributes.new(name='RyuLockColor',type='FLOAT_COLOR',domain='POINT');color.data.foreach_set('color',[x for col in colors for x in col])
 groups={n:[] for n in bone_names}
 for index,t in enumerate(params):
  if len(bone_names)==1:groups[bone_names[0]].append((index,1));continue
  u=min(len(bone_names)-1,t*len(bone_names));a=min(len(bone_names)-2,int(u));f=u-a
  if 1-f>.00001:groups[bone_names[a]].append((index,1-f))
  if f>.00001:groups[bone_names[a+1]].append((index,f))
 skin(obj,groups)
 return obj

def build_details(tails,whiskers):
 hair=material('Ryu_Sculpted_Locks',(1,1,1),.4,.1,True)
 whisker_mat=material('Ryu_Whisker_Silk',(1,1,1),.35,.16,True)
 cream=((.34,.17,.065),(.98,.83,.59));crimson=((.10,.002,.007),(.64,.035,.025));gold=((.22,.09,.012),(.92,.65,.24))
 objects=[]
 for spec in tails:objects.append(sweep(spec,hair,crimson if spec['red'] else cream,bone_names=[spec['name']+f'_{j}' for j in range(4)]))
 for spec in whiskers:objects.append(sweep(spec,whisker_mat,gold,thickness=1,steps=64,bone_names=[spec['name']+f'_{j}' for j in range(5)]))
 skinmat=material('Ryu_Tail_Collar',(.26,.009,.015),.48,.06)
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=V((0,-.024,-.674)))
 collar=bpy.context.object;collar.name='Tail_Plume_Collar';collar.scale=(.021,.018,.021)
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);collar.data.materials.append(skinmat)
 for f in collar.data.polygons:f.use_smooth=True
 group=collar.vertex_groups.new(name='Tail_Fan');group.add(list(range(len(collar.data.vertices))),1,'REPLACE');objects.append(collar)
 return objects
