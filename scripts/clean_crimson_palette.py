"""Assign solid anatomical colours without interpolated red/white vertex paint."""
import bpy,os,numpy as np

def clean_palette(mesh):
 coordinates=np.array([v.co[:] for v in mesh.data.vertices]);centres=np.array([np.mean(coordinates[list(f.vertices)],axis=0) for f in mesh.data.polygons]);x,y,z=centres.T
 def polygon(points):
  inside=np.zeros(len(x),bool);a=points[-1]
  for b in points:
   inside^=((a[1]>z)!=(b[1]>z))&(x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1]+1e-20)+a[0]);a=b
  return inside
 labels=np.array([f.material_index for f in mesh.data.polygons])
 mane=polygon([(-.44,.26),(-.52,.34),(-.72,.45),(-.94,.36),(-.97,.20),(-.89,-.05),(-.72,-.10),(-.70,.12),(-.55,.16),(-.44,.18)])&((z>.15)|(x<-.82))
 beard=polygon([(-.53,.15),(-.43,.15),(-.34,.11),(-.35,.045),(-.43,.055),(-.53,.10)])
 horn=(labels==1)&(z>.29)&(x>-.74)&(x<-.47)&(abs(y)<.08)
 fan=polygon([(.48,.10),(.46,.20),(.63,.30),(.80,.32),(.95,.23),(.98,.08),(.91,-.06),(.84,-.10),(.81,.01),(.69,.09),(.59,.10)])
 labels[((mane|beard)&~horn)|fan]=2
 # The cheek and forehead are skin, including stray white paint by the eye.
 cheek=((x+.425)/.073)**2+((z-.244)/.045)**2<1
 labels[cheek]=0
 for face,label in zip(mesh.data.polygons,labels):face.material_index=int(label)
 def linear(c):
  a=np.array(c);return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
 for index,(colour,metal,rough) in enumerate([((.68,.035,.065),.06,.46),((.87,.62,.28),.45,.36),((.96,.84,.63),.02,.60)]):
  mat=mesh.data.materials[index];shader=mat.node_tree.nodes.get('Principled BSDF')
  for link in list(shader.inputs['Base Color'].links):mat.node_tree.links.remove(link)
  shader.inputs['Base Color'].default_value=(*linear(colour),1);shader.inputs['Metallic'].default_value=metal;shader.inputs['Roughness'].default_value=rough
 for attribute in list(mesh.data.color_attributes):mesh.data.color_attributes.remove(attribute)

if __name__=='__main__':
 for filename in ['crimson-refined.blend','crimson-refined-rigged.blend']:
  bpy.ops.wm.open_mainfile(filepath=os.path.abspath('art/'+filename));mesh=bpy.data.objects['Crimson_Refined_Sculpt'];clean_palette(mesh)
  bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/'+filename))
  rig=bpy.data.objects.get('Crimson_Native_Flight_Rig')
  if rig:
   bpy.ops.object.select_all(action='DESELECT')
   for obj in bpy.context.scene.objects:
    if obj.type in ('MESH','ARMATURE'):obj.select_set(True)
   bpy.context.view_layer.objects.active=rig
   bpy.ops.export_scene.gltf(filepath=os.path.abspath('tmp/crimson-native-rig-raw.glb'),export_format='GLB',use_selection=True,export_skins=True,export_animations=True,export_animation_mode='ACTIONS',export_extras=True,export_force_sampling=True)
