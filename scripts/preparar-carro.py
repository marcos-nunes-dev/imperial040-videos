# Prepara um modelo de carro no Blender para o estilo "linhas" do projeto.
# Converte .fbx/.obj/.blend/.glb/.gltf → carro.glb limpo:
#   - remove luzes, câmeras, texturas e materiais (não usamos)
#   - aplica transformações e simplifica malhas muito pesadas (menos linhas sujas)
#   - escala para o comprimento real e apoia no chão
#   - frente do carro apontando para +Z (padrão do projeto)
#   - rodas ficam com o nome "wheel_*" se o modelo já tiver nomes reconhecíveis
#
# Uso (PowerShell, na pasta do projeto):
#   & "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --python scripts/preparar-carro.py -- <entrada> <saida.glb> [comprimento_m] [max_faces]
# Ex.:
#   ... -- C:\Users\voce\Downloads\gol.fbx public\videos\curva-sem-rodar\carro.glb 3.9 60000
import bpy, sys, os, math
from mathutils import Vector

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
if len(argv) < 2:
    print("Uso: blender -b --python preparar-carro.py -- <entrada> <saida.glb> [comprimento_m] [max_faces]")
    sys.exit(1)
src, dst = argv[0], argv[1]
length = float(argv[2]) if len(argv) > 2 else 4.0
max_faces = int(argv[3]) if len(argv) > 3 else 60000

bpy.ops.wm.read_factory_settings(use_empty=True)
ext = os.path.splitext(src)[1].lower()
if ext == ".blend":
    bpy.ops.wm.open_mainfile(filepath=src)
elif ext == ".fbx":
    bpy.ops.import_scene.fbx(filepath=src)
elif ext == ".obj":
    bpy.ops.wm.obj_import(filepath=src)
elif ext in (".glb", ".gltf"):
    bpy.ops.import_scene.gltf(filepath=src)
else:
    raise SystemExit("Formato não suportado: " + ext)

# fora tudo que não é malha
for o in list(bpy.data.objects):
    if o.type != "MESH":
        if o.type != "EMPTY":
            bpy.data.objects.remove(o, do_unlink=True)

meshes = [o for o in bpy.data.objects if o.type == "MESH"]
bpy.ops.object.select_all(action="DESELECT")
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
# desfaz hierarquias mantendo a posição, aplica transformações
bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
for o in meshes:
    o.data.materials.clear()

# simplifica se pesado demais
total = sum(len(o.data.polygons) for o in meshes)
print(f"Faces: {total}")
if total > max_faces:
    ratio = max_faces / total
    for o in meshes:
        m = o.modifiers.new("dec", "DECIMATE")
        m.ratio = ratio
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier="dec")
    print(f"Simplificado para ~{max_faces} faces (ratio {ratio:.2f})")

# caixa total
mn = Vector((1e9, 1e9, 1e9)); mx = Vector((-1e9, -1e9, -1e9))
for o in meshes:
    for v in o.bound_box:
        w = o.matrix_world @ Vector(v)
        mn = Vector(map(min, mn, w)); mx = Vector(map(max, mx, w))
size = mx - mn
# No Blender o eixo "frente" costuma ser Y. O comprimento é o maior entre X e Y.
long_axis_x = size.x > size.y
s = length / (size.x if long_axis_x else size.y)
center = (mn + mx) / 2
for o in meshes:
    o.location -= Vector((center.x, center.y, mn.z))
bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.transform_apply(location=True, rotation=False, scale=False)
for o in meshes:
    o.scale = (s, s, s)
    if long_axis_x:
        # deixa o comprimento no eixo Y do Blender (que vira Z no glTF)
        o.rotation_euler.z += math.radians(90)
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

# nomeia rodas
for o in meshes:
    n = o.name.lower()
    if any(k in n for k in ("wheel", "roda", "tire", "tyre", "pneu", "rim")) and not n.startswith("wheel_"):
        o.name = "wheel_" + o.name

os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)
# glTF: +Y do Blender vira -Z. A frente do carro deve acabar em +Z: se ficar ao contrário,
# use rotateY: 180 no CarModel do roteiro.
bpy.ops.export_scene.gltf(filepath=dst, export_format="GLB", export_materials="NONE", export_apply=True, export_yup=True)
print("Salvo:", dst, f"comprimento {length} m")
