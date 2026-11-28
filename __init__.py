import os
import json
from aiohttp import web
from server import PromptServer
import folder_paths
from .nodes import MoRanSixDomainNode

NODE_CLASS_MAPPINGS = {"MoRanSixDomainNode": MoRanSixDomainNode}
NODE_DISPLAY_NAME_MAPPINGS = {"MoRanSixDomainNode": "★ 墨染六区图文组合 (画廊版)"}
WEB_DIRECTORY = "./web"
__all__ = ['NODE_CLASS_MAPPINGS', 'NODE_DISPLAY_NAME_MAPPINGS', 'WEB_DIRECTORY']

# 获取预设存储目录
def get_preset_dir():
    output_dir = folder_paths.get_output_directory()
    preset_dir = os.path.join(output_dir, "Moran_Presets")
    if not os.path.exists(preset_dir):
        os.makedirs(preset_dir)
    return preset_dir

@PromptServer.instance.routes.get("/moran/history")
async def get_moran_history(request):
    output_dir = folder_paths.get_output_directory()
    records = []
    for root, dirs, files in os.walk(output_dir):
        # 跳过预设文件夹
        if "Moran_Presets" in root: continue
        for f in files:
            if f.startswith("Moran_Combo") and f.endswith(".json"):
                png_name = f.replace(".json", ".png")
                if os.path.exists(os.path.join(root, png_name)):
                    try:
                        with open(os.path.join(root, f), "r", encoding="utf-8") as file:
                            prompts = json.load(file)
                        rel_path = os.path.relpath(root, output_dir)
                        if rel_path == ".": rel_path = ""
                        records.append({"filename": png_name, "subfolder": rel_path, "prompts": prompts})
                    except: pass
    records.sort(key=lambda x: x["filename"], reverse=True)
    return web.json_response(records)

@PromptServer.instance.routes.post("/moran/delete")
async def delete_moran_history(request):
    try:
        data = await request.post()
        filename = data.get("filename")
        subfolder = data.get("subfolder", "")
        if not filename or not filename.startswith("Moran_Combo"):
            return web.json_response({"status": "error", "msg": "非法文件名"})
        output_dir = folder_paths.get_output_directory()
        folder = os.path.join(output_dir, subfolder)
        png_path = os.path.join(folder, filename)
        json_path = os.path.join(folder, filename.replace(".png", ".json"))
        if os.path.exists(png_path): os.remove(png_path)
        if os.path.exists(json_path): os.remove(json_path)
        return web.json_response({"status": "success"})
    except Exception as e:
        return web.json_response({"status": "error", "msg": str(e)})

# ============ 新增：预设的物理存储 API ============

@PromptServer.instance.routes.post("/moran/save_preset")
async def save_preset(request):
    try:
        data = await request.json()
        name = data.get("name")
        prompts = data.get("prompts")
        if not name or not prompts: return web.json_response({"status": "error"})
        
        # 清理非法字符作为文件名
        safe_name = "".join([c for c in name if c.isalpha() or c.isdigit() or c in (' ', '-', '_')]).rstrip()
        preset_dir = get_preset_dir()
        file_path = os.path.join(preset_dir, f"{safe_name}.json")
        
        with open(file_path, "w", encoding="utf-8") as f:
            json.dump(prompts, f, ensure_ascii=False, indent=4)
            
        return web.json_response({"status": "success"})
    except Exception as e:
        return web.json_response({"status": "error", "msg": str(e)})

@PromptServer.instance.routes.get("/moran/get_presets")
async def get_presets(request):
    preset_dir = get_preset_dir()
    presets = []
    if os.path.exists(preset_dir):
        for f in os.listdir(preset_dir):
            if f.endswith(".json"):
                try:
                    with open(os.path.join(preset_dir, f), "r", encoding="utf-8") as file:
                        prompts = json.load(file)
                        presets.append({"name": f.replace(".json", ""), "prompts": prompts})
                except: pass
    presets.sort(key=lambda x: x["name"])
    return web.json_response(presets)

@PromptServer.instance.routes.post("/moran/delete_preset")
async def delete_preset(request):
    try:
        data = await request.post()
        name = data.get("name")
        if not name: return web.json_response({"status": "error"})
        preset_dir = get_preset_dir()
        file_path = os.path.join(preset_dir, f"{name}.json")
        if os.path.exists(file_path):
            os.remove(file_path)
        return web.json_response({"status": "success"})
    except Exception as e:
        return web.json_response({"status": "error", "msg": str(e)})