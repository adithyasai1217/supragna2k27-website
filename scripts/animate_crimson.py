"""Author visible, phase-offset flight articulation on the existing skin."""
import bpy,math,os
from mathutils import Vector,Quaternion

def animate_rig(rig):
 previous=rig.animation_data.action if rig.animation_data else None
 rig.animation_data_clear()
 if previous and previous.users==0:bpy.data.actions.remove(previous)
 for p in rig.pose.bones:p.rotation_mode='QUATERNION';p.location=(0,0,0);p.scale=(1,1,1);p.rotation_quaternion=(1,0,0,0)
 scene=bpy.context.scene;scene.render.fps=30;scene.frame_start=1;scene.frame_end=226
 def smooth(a,b,t):
  u=max(0,min(1,(t-a)/(b-a)));return u*u*(3-2*u)
 for frame in range(1,227,3):
  t=(frame-1)/30;phase=t/7.5*math.pi*2;exhale=smooth(1.2,1.8,t)*(1-smooth(3,3.6,t))
  for p in rig.pose.bones:
   info=p.bone;role=info.get('role');angle=0
   if role=='body':angle=.0025*math.sin(phase*2-info['index']*.22)
   elif role=='head':angle=.060*math.sin(phase*2-.6)
   elif role=='jaw':angle=-.10+.36*exhale+.020*math.sin(phase*2-1)
   elif role=='tail':angle=.10*math.sin(phase*2-info['lag'])
   elif role=='whisker':angle=(.012 if info['joint']==0 else .055)*math.sin(phase*2-info['lag'])
   elif role=='limb':
    joint=info['joint'];lag=(0 if p.name.startswith('Fore') else 1.7)+(0 if '_L_' in p.name else math.pi)
    angle=[.24,-.38,.20][joint]*math.sin(phase*2-lag-joint*.65)
   elif role=='eye':
    blink=math.exp(-((t-2.6)/.075)**2)+math.exp(-((t-6.1)/.075)**2);p.scale=(1,max(.08,1-.92*blink),1);p.keyframe_insert(data_path='scale',frame=frame,group=p.name);continue
   elif role=='root':
    p.location=(0,0,.004*math.sin(phase*2));p.scale=(1,1+.006*math.sin(phase*2),1);p.keyframe_insert(data_path='location',frame=frame,group=p.name);p.keyframe_insert(data_path='scale',frame=frame,group=p.name);continue
   axis=p.bone.matrix_local.to_3x3().inverted()@Vector((0,1,0));p.rotation_quaternion=Quaternion(axis.normalized(),angle);p.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=p.name)
 rig.animation_data.action.name='Crimson_Living_Pose';scene.frame_set(1)

if __name__=='__main__':
 bpy.ops.wm.open_mainfile(filepath=os.path.abspath('art/crimson-refined-rigged.blend'));rig=bpy.data.objects['Crimson_Native_Flight_Rig'];animate_rig(rig)
 bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('art/crimson-refined-rigged.blend'))
 bpy.ops.object.select_all(action='DESELECT')
 for obj in bpy.context.scene.objects:
  if obj.type in ('MESH','ARMATURE'):obj.select_set(True)
 bpy.context.view_layer.objects.active=rig
 bpy.ops.export_scene.gltf(filepath=os.path.abspath('tmp/crimson-native-rig-raw.glb'),export_format='GLB',use_selection=True,export_skins=True,export_animations=True,export_animation_mode='ACTIONS',export_extras=True,export_force_sampling=True)
