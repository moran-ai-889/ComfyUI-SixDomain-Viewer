import json
import os
import numpy as np
from PIL import Image, PngImagePlugin
import folder_paths

class MoRanSixDomainNode:
    @classmethod
    def INPUT_TYPES(s):
        return {
            "required": {
                "image": ("IMAGE",),
                "filename_prefix": ("STRING", {"default": "Moran_Combo"}),
            },
            "optional": {
                "auto_show": ("BOOLEAN", {"default": True, "label_on": "自动打开画廊", "label_off": "静默保存"}),
            },
            "hidden": {"prompt": "PROMPT"}
        }

    RETURN_TYPES = ()
    FUNCTION = "process_and_save"
    OUTPUT_NODE = True
    CATEGORY = "MoRanNode"

    def process_and_save(self, image, filename_prefix, auto_show=True, prompt=None):
        prompts_data = {}
        
        if prompt:
            # 黑名单 1：常见的系统参数键名，绝对不是提示词
            blacklist_keys = ["resize", "channel_mode", "batch_mode", "method", "sampler_name", "scheduler", "filename_prefix", "ckpt_name", "lora_name", "vae_name", "control_after_generate"]
            # 黑名单 2：常见的下拉框可选值，绝对不是提示词
            blacklist_values = ["match_latent_size", "grayscale", "independent_images", "euler", "normal", "simple", "karras", "true", "false", "enable", "disable", "none", "enabled", "disabled"]

            for node_id, node_data in prompt.items():
                class_type = node_data.get("class_type", "")
                title = node_data.get("_meta", {}).get("title", class_type)
                inputs = node_data.get("inputs", {})
                
                for k, v in inputs.items():
                    if isinstance(v, str):
                        v_clean = v.strip()
                        
                        # 过滤规则 1：太短的不是提示词
                        if len(v_clean) < 10: 
                            continue
                            
                        # 过滤规则 2：命中黑名单的键或值
                        if k in blacklist_keys or v_clean.lower() in blacklist_values:
                            continue
                            
                        # 过滤规则 3：含有下划线且没有空格的通常是系统参数（如 match_latent_size）
                        if "_" in v_clean and " " not in v_clean and len(v_clean) < 30:
                            continue
                            
                        # 过滤规则 4：带有文件后缀的模型名或图片名
                        if any(ext in v_clean for ext in [".safetensors", ".png", ".jpg", ".pt", ".bin", ".ckpt"]):
                            continue
                            
                        # 过滤规则 5：如果是纯英文字母且没有逗号/空格（比如某种设定名），如果比较短则过滤
                        if v_clean.isascii() and "," not in v_clean and " " not in v_clean and len(v_clean) < 20:
                            continue
                            
                        # 剩下的，必然是你手打的提示词或自然语言文本！
                        label = f"[{title}] -> {k}"
                        
                        # 如果同一个节点有多个相同标签，加个序号
                        count = 1
                        final_label = label
                        while final_label in prompts_data:
                            final_label = f"{label}_{count}"
                            count += 1
                        
                        prompts_data[final_label] = v_clean

        if not prompts_data:
            prompts_data["系统提示"] = "未检测到有效文本。"

        results = list()
        output_dir = folder_paths.get_output_directory()
        full_output_folder, filename, counter, subfolder, filename_prefix = folder_paths.get_save_image_path(filename_prefix, output_dir, image[0].shape[1], image[0].shape[0])
        
        for (batch_number, image_tensor) in enumerate(image):
            i = 255. * image_tensor.cpu().numpy()
            img = Image.fromarray(np.clip(i, 0, 255).astype(np.uint8))
            
            file = f"{filename}_{counter:05}_.png"
            file_path = os.path.join(full_output_folder, file)
            
            metadata = PngImagePlugin.PngInfo()
            metadata.add_text("MoranPrompts", json.dumps(prompts_data, ensure_ascii=False))
            img.save(file_path, pnginfo=metadata, compress_level=4)
            
            json_file = f"{filename}_{counter:05}_.json"
            with open(os.path.join(full_output_folder, json_file), "w", encoding="utf-8") as f:
                json.dump(prompts_data, f, ensure_ascii=False, indent=4)

            results.append({"filename": file, "subfolder": subfolder, "type": "output"})
            counter += 1

        return {
            "ui": {
                "images": results,
                "prompts": [prompts_data],
                "auto_show": [auto_show]
            }
        }