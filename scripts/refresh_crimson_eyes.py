"""Rebuild the fitted eyes on existing masters without rebinding the body."""
import ast,os,math,bpy,numpy as np
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree

source=ast.parse(Path('scripts/refine_crimson_model.py').read_text())
functions=[node for node in source.body if isinstance(node,ast.FunctionDef) and node.name in ('srgb','material','fit_eyes')]
exec(compile(ast.Module(body=functions,type_ignores=[]),'<shared eye builder>','exec'))
for filename in ['crimson-refined.blend','crimson-refined-rigged.blend']:
 bpy.ops.wm.open_mainfile(filepath=os.path.abspath('art/'+filename))
 mesh=bpy.data.objects['Crimson_Refined_Sculpt'];fit_eyes(mesh)
 rig=bpy.data.objects.get('Crimson_Native_Flight_Rig')
 if rig:
  bpy.context.view_layer.objects.active=rig;bpy.ops.object.mode_set(mode='EDIT')
  for side in ['L','R']:
   eye=bpy.data.objects['Iris_'+side];center=sum((v.co for v in eye.data.vertices),Vector())/len(eye.data.vertices)
   bone=rig.data.edit_bones['Eye_'+side];bone.head=center;bone.tail=center+Vector((0,0,.02))
  bpy.ops.object.mode_set(mode='OBJECT')
  for side in ['L','R']:
   for prefix in ['Iris_','Pupil_']:
    eye=bpy.data.objects[prefix+side];group=eye.vertex_groups.new(name='Eye_'+side);group.add(list(range(len(eye.data.vertices))),1,'REPLACE');eye.parent=rig
    modifier=eye.modifiers.new('Eye blink rig','ARMATURE');modifier.object=rig
 bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/'+filename))
 if rig:
  bpy.ops.object.select_all(action='DESELECT')
  for obj in bpy.context.scene.objects:
   if obj.type in ('MESH','ARMATURE'):obj.select_set(True)
  bpy.context.view_layer.objects.active=rig
  bpy.ops.export_scene.gltf(filepath=os.path.abspath('tmp/crimson-native-rig-raw.glb'),export_format='GLB',use_selection=True,export_skins=True,export_animations=True,export_animation_mode='ACTIONS',export_extras=True,export_force_sampling=True)
