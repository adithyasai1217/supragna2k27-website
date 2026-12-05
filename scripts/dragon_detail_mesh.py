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
  angle=k/12*math.pi*2
  x,y=math.sin(angle),math.cos(angle)
  length=.16+.065*(.5+.5*math.cos(k*1.9));spread=.022+.015*(.5+.5*math.sin(k*1.3))
  points=[(x*.010,-.024+y*.010,-.670),(x*.019,-.020+y*.020,-.735),(x*spread,-.004+y*spread,-.678-length*.82),(x*.013,.012+y*.017,-.678-length)]
  tails.append(dict(name=f'TailLock_{k:02d}',points=points,width=.009+.003*(.5+.5*math.cos(k*1.6)),red=k%3!=0,radial=(x,y,0),joints=4,index=k))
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
  if '_Fang_' in spec['name']:radius=width*(1-t)**.75+.00004
  elif spec['name'].startswith('Whisker'):radius=width*(1-t)**.85+.00016
  else:radius=width*(.65+.50*math.sin(math.pi*t))*(1-t)**.8+.00015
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
 for spec in tails:objects.append(sweep(spec,hair,crimson if spec['red'] else cream,thickness=.7,bone_names=[spec['name']+f'_{j}' for j in range(4)]))
 for spec in whiskers:objects.append(sweep(spec,whisker_mat,gold,thickness=1,steps=64,bone_names=[spec['name']+f'_{j}' for j in range(5)]))
 return objects


def build_mouth():
 red=material('Ryu_Mandible_Skin',(1,1,1),.52,.04,True)
 inside=material('Ryu_Oral_Cavity',(.035,.001,.003),.65,0)
 lower=material('Ryu_Lower_Fangs',(.82,.66,.39),.32,.04)
 upper=material('Ryu_Upper_Fangs',(.82,.66,.39),.32,.04)
 objects=[];vertices=[];faces=[];colors=[];rows=36;sides=24
 for i in range(rows+1):
  t=i/rows;z=.797+.138*t;y=.080-.020*t-.010*math.sin(math.pi*t)
  end=1 if t<.88 else max(.015,math.sqrt(max(0,1-((t-.88)/.12)**2)))
  width=(.018+.009*math.sin(math.pi*t))*end;depth=(.008+.008*math.sin(math.pi*t))*end
  for j in range(sides):
   theta=j/sides*math.pi*2
   vertices.append(V((width*math.cos(theta),y+depth*math.sin(theta),z)))
   cream=max(0,min(1,(-math.sin(theta)-.60)/.30))*.8
   redcol=(.28,.008,.012);ivory=(.60,.39,.17)
   colors.append(tuple(a+(b-a)*cream for a,b in zip(redcol,ivory))+(1,))
 for i in range(rows):
  for j in range(sides):faces.append((i*sides+j,(i+1)*sides+j,(i+1)*sides+(j+1)%sides,i*sides+(j+1)%sides))
 for end in [0,rows]:
  center=len(vertices);t=end/rows;vertices.append(V((0,.080-.020*t-.010*math.sin(math.pi*t),.797+.138*t)));colors.append((.28,.008,.012,1))
  for j in range(sides):faces.append((center,end*sides+j,end*sides+(j+1)%sides) if end==0 else (center,end*sides+(j+1)%sides,end*sides+j))
 data=bpy.data.meshes.new('Clean_Mandible');data.from_pydata(vertices,[],[tuple(reversed(face)) for face in faces]);data.materials.append(red);data.materials.append(inside)
 color=data.color_attributes.new(name='RyuLockColor',type='FLOAT_COLOR',domain='POINT');color.data.foreach_set('color',[v for c in colors for v in c])
 obj=bpy.data.objects.new('Clean_Mandible',data);bpy.context.collection.objects.link(obj)
 for face in data.polygons:
  face.use_smooth=True
  # The top of the mandible forms the dark interior, not a second row of lips.
  if sum(data.vertices[n].co.z for n in face.vertices)/len(face.vertices)>.080-.027*((-sum(data.vertices[n].co.y for n in face.vertices)/len(face.vertices)-.797)/.138)+.003:face.material_index=1
 group=obj.vertex_groups.new(name='Jaw');group.add(list(range(len(data.vertices))),1,'REPLACE');objects.append(obj)
 # The palate hides the cut seam beneath the original sculpted upper muzzle.
 bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,location=V((0,.095,.866)))
 palate=bpy.context.object;palate.name='Upper_Palate';palate.scale=(.028,.068,.0025)
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);palate.data.materials.append(inside)
 for f in palate.data.polygons:f.use_smooth=True
 g=palate.vertex_groups.new(name='Head');g.add(list(range(len(palate.data.vertices))),1,'REPLACE');objects.append(palate)
 for is_upper,mat in [(False,lower),(True,upper)]:
  for sign in [-1,1]:
   for k in range(8):
    t=.20+k*.095;z=.797+.138*t;width=.018+.009*math.sin(math.pi*t)
    y=.093 if is_upper else .080-.027*t+.009
    z+=.004 if is_upper else 0
    height=((.015 if is_upper else .011) if k==6 else .006+.002*math.sin(k*.9))*(1 if not is_upper else -1)
    x=sign*width*.80
    spec=dict(name=('Upper' if is_upper else 'Lower')+f'_Fang_{sign}_{k}',points=[(x,y,z),(x,y+height*.45,z-.001),(x*.98,y+height*.9,z-.002),(x*.95,y+height,z-.004)],width=.0022 if k!=6 else .0032,radial=(1,0,0))
    objects.append(sweep(spec,mat,((1,1,1),(1,1,1)),thickness=.85,steps=16,radial=10,bone_names=['Head' if is_upper else 'Jaw']))
 return objects
