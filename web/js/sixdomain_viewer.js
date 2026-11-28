import { app } from "/scripts/app.js";

const style = document.createElement("style");
style.textContent = `
  .moran-gallery-window {
    position: fixed; top: 80px; right: 20px;
    width: 850px; height: 600px; 
    min-width: 600px; min-height: 400px; 
    background: rgba(20, 22, 28, 0.95);
    border: 1px solid rgba(255,255,255,0.15); border-radius: 12px;
    box-shadow: 0 15px 40px rgba(0,0,0,0.8), 0 0 20px rgba(139, 92, 246, 0.15);
    display: none; flex-direction: column; overflow: hidden;
    font-family: 'Segoe UI', sans-serif; z-index: 99999;
    resize: both; 
  }
  .moran-gallery-header {
    padding: 12px 20px; background: rgba(255,255,255,0.03); border-bottom: 1px solid rgba(255,255,255,0.1);
    display: flex; justify-content: space-between; align-items: center; cursor: move; user-select: none;
  }
  .moran-gallery-body { display: flex; flex: 1; overflow: hidden; }
  .moran-gallery-list {
    width: 220px; padding: 10px; overflow-y: auto; border-right: 1px solid rgba(255,255,255,0.1);
    display: flex; flex-direction: column; gap: 6px; background: rgba(0,0,0,0.3);
  }
  .moran-gallery-list::-webkit-scrollbar, .moran-detail-text::-webkit-scrollbar { width: 4px; }
  .moran-gallery-list::-webkit-scrollbar-thumb, .moran-detail-text::-webkit-scrollbar-thumb { background: transparent; border-radius: 4px; transition: 0.2s; }
  .moran-gallery-list:hover::-webkit-scrollbar-thumb, .moran-detail-text:hover::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); }
  .moran-history-item {
    padding: 8px 10px; border-radius: 6px; cursor: pointer; font-size: 12px;
    background: rgba(255,255,255,0.03); color: #aaa; border: 1px solid transparent;
    transition: all 0.2s; display: flex; justify-content: space-between; align-items: center;
  }
  .moran-history-item:hover { background: rgba(255,255,255,0.08); color: #fff; }
  .moran-history-item.active { border-color: #8b5cf6; background: rgba(139, 92, 246, 0.2); color: #fff; }
  .moran-del-btn {
    background: transparent; color: #ef4444; border: none; font-size: 14px; 
    cursor: pointer; opacity: 0; transition: 0.2s; padding: 2px;
  }
  .moran-history-item:hover .moran-del-btn { opacity: 1; }
  .moran-gallery-detail { flex: 1; display: flex; overflow: hidden; }
  .moran-detail-text { flex: 1; padding: 20px; overflow-y: auto; border-right: 1px solid rgba(255,255,255,0.1); }
  .moran-detail-image { flex: 1.5; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(0,0,0,0.5); }
  .moran-detail-image img { max-width: 100%; max-height: 100%; object-fit: contain; border-radius: 8px; }
  .moran-prompt-block { margin-bottom: 12px; background: rgba(255,255,255,0.03); padding: 10px; border-radius: 6px; border-left: 3px solid #8b5cf6; }
  .moran-prompt-title { color: #a78bfa; font-weight: bold; font-size: 13px; margin-bottom: 4px; }
  .moran-prompt-content { color: #d1d5db; font-size: 12px; line-height: 1.5; word-wrap: break-word; }
  .moran-btn { background: rgba(139, 92, 246, 0.2); color: #a78bfa; border: 1px solid rgba(139, 92, 246, 0.5); padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px; transition: 0.2s; }
  .moran-btn:hover { background: rgba(139, 92, 246, 0.4); color: #fff; }
  .moran-close-btn { background: transparent; color: #ef4444; border: none; font-size: 24px; cursor: pointer; }
  .moran-preset-panel {
    position: absolute; top: 50px; right: 20px; width: 300px; max-height: 400px;
    background: rgba(30, 35, 45, 0.95); border: 1px solid rgba(139, 92, 246, 0.5);
    border-radius: 8px; box-shadow: 0 10px 30px rgba(0,0,0,0.8);
    display: none; flex-direction: column; z-index: 100000; overflow: hidden;
  }
  .moran-preset-header { padding: 10px; background: rgba(139, 92, 246, 0.2); color: #fff; font-weight: bold; display: flex; justify-content: space-between; }
  .moran-preset-list { flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 8px; }
  .moran-preset-item { padding: 8px; background: rgba(255,255,255,0.05); border-radius: 4px; display: flex; flex-direction: column; gap: 6px; }
  .moran-preset-name { color: #a78bfa; font-size: 12px; flex: 1; overflow: hidden; text-overflow: ellipsis; cursor: pointer;}
`;
document.head.appendChild(style);

let galleryWin = null;
let currentRecordPrompts = null;

function createWindow() {
    if (galleryWin) return;
    galleryWin = document.createElement("div");
    galleryWin.className = "moran-gallery-window";
    galleryWin.innerHTML = `
      <div class="moran-gallery-header">
        <div style="font-size:16px; font-weight:bold; color:#4ade80; letter-spacing:1px; display:flex; align-items:center; gap:15px;">
          墨染历史图库
          <button id="moran-open-presets" class="moran-btn" style="background:rgba(74,222,128,0.15); color:#4ade80; border-color:rgba(74,222,128,0.4);">📁 我的预设库</button>
          <button id="moran-clear-all" class="moran-btn" style="background:rgba(239,68,68,0.15); color:#ef4444; border-color:rgba(239,68,68,0.4);">🗑️ 清空旧库</button>
        </div>
        <button class="moran-close-btn">✕</button>
      </div>
      <div class="moran-gallery-body">
        <div class="moran-gallery-list" id="moran-hist-list">加载中...</div>
        <div class="moran-gallery-detail">
          <div class="moran-detail-text" id="moran-detail-text"></div>
          <div class="moran-detail-image" id="moran-detail-img-container"></div>
        </div>
      </div>
      <div class="moran-preset-panel" id="moran-preset-panel">
        <div class="moran-preset-header">
          <span>📁 我的预设库</span>
          <button id="moran-close-presets" style="background:none;border:none;color:#ef4444;cursor:pointer;">✕</button>
        </div>
        <div class="moran-preset-list" id="moran-preset-list"></div>
      </div>
    `;
    document.body.appendChild(galleryWin);
    
    galleryWin.querySelector(".moran-close-btn").onclick = () => galleryWin.style.display = "none";
    galleryWin.querySelector("#moran-open-presets").onclick = () => { renderPresets(); galleryWin.querySelector("#moran-preset-panel").style.display = "flex"; };
    galleryWin.querySelector("#moran-close-presets").onclick = () => { galleryWin.querySelector("#moran-preset-panel").style.display = "none"; };

    galleryWin.querySelector("#moran-clear-all").onclick = async () => {
        if(!confirm("确定清空所有历史记录吗？这会删除output目录里的图！")) return;
        const res = await fetch("/moran/history");
        const data = await res.json();
        for (let r of data) {
            const fd = new FormData();
            fd.append("filename", r.filename);
            fd.append("subfolder", r.subfolder);
            await fetch("/moran/delete", { method: "POST", body: fd });
        }
        openGallery();
    };

    let isDragging = false, startX, startY, startLeft, startTop;
    const header = galleryWin.querySelector(".moran-gallery-header");
    header.addEventListener("mousedown", (e) => {
        if (e.target.tagName === 'BUTTON') return; 
        isDragging = true; startX = e.clientX; startY = e.clientY;
        const rect = galleryWin.getBoundingClientRect();
        startLeft = rect.left; startTop = rect.top;
        galleryWin.style.transform = "none"; 
        galleryWin.style.left = startLeft + "px"; galleryWin.style.top = startTop + "px";
        galleryWin.style.right = "auto";
    });
    window.addEventListener("mousemove", (e) => {
        if (!isDragging) return;
        galleryWin.style.left = (startLeft + e.clientX - startX) + "px";
        galleryWin.style.top = (startTop + e.clientY - startY) + "px";
    });
    window.addEventListener("mouseup", () => isDragging = false);
}

async function openGallery() {
    createWindow();
    galleryWin.style.display = "flex";
    const listContainer = galleryWin.querySelector("#moran-hist-list");
    listContainer.innerHTML = "<div style='color:#888;font-size:12px;padding:10px;'>扫描中...</div>";

    try {
        const res = await fetch("/moran/history");
        const data = await res.json();
        if (data.length === 0) {
            listContainer.innerHTML = "<div style='color:#666; font-size:12px; padding:10px;'>暂无历史记录</div>";
            return;
        }
        listContainer.innerHTML = "";
        data.forEach((record, index) => {
            const itemDiv = document.createElement("div");
            itemDiv.className = "moran-history-item";
            const textSpan = document.createElement("span");
            textSpan.innerText = record.filename;
            textSpan.style.flex = "1"; textSpan.style.overflow = "hidden"; textSpan.style.textOverflow = "ellipsis";
            
            const delBtn = document.createElement("button");
            delBtn.className = "moran-del-btn"; delBtn.innerHTML = "✖";
            delBtn.onclick = async (e) => {
                e.stopPropagation();
                if (!confirm(`确定要永久删除 ${record.filename} 吗？`)) return;
                const formData = new FormData();
                formData.append("filename", record.filename);
                formData.append("subfolder", record.subfolder);
                await fetch("/moran/delete", { method: "POST", body: formData });
                itemDiv.remove();
            };
            itemDiv.appendChild(textSpan); itemDiv.appendChild(delBtn);
            itemDiv.onclick = () => {
                listContainer.querySelectorAll(".moran-history-item").forEach(el => el.classList.remove("active"));
                itemDiv.classList.add("active");
                renderDetail(record);
            };
            listContainer.appendChild(itemDiv);
            if (index === 0) itemDiv.click();
        });
    } catch (e) {
        listContainer.innerHTML = "<div style='color:red; font-size:12px; padding:10px;'>接口连接失败</div>";
    }
}

function renderDetail(record) {
    currentRecordPrompts = record.prompts;
    const imgContainer = galleryWin.querySelector("#moran-detail-img-container");
    imgContainer.innerHTML = `<img src="/view?filename=${encodeURIComponent(record.filename)}&type=output&subfolder=${encodeURIComponent(record.subfolder)}">`;
    const textContainer = galleryWin.querySelector("#moran-detail-text");
    let html = `<div style="font-size:12px; color:#888; margin-bottom:10px; border-bottom:1px solid rgba(255,255,255,0.1); padding-bottom:8px;">目录: ${record.subfolder || 'output'}</div>`;
    for (const [key, val] of Object.entries(record.prompts)) {
        if (!val || val.trim() === "") continue;
        // 如果是负向提示词，我们可以选择性隐藏不显示在预览里
        const isNeg = key.includes("负向") || key.toLowerCase().includes("negative");
        if (isNeg) continue; 
        
        html += `<div class="moran-prompt-block"><div class="moran-prompt-title"><span>${key}</span></div><div class="moran-prompt-content">${val}</div></div>`;
    }
    html += `<button id="moran-save-preset-btn" class="moran-btn" style="width:100%; padding:8px; margin-top:10px; background:rgba(139, 92, 246, 0.4); color:#fff; font-size:14px;">💾 存入库 (持久化)</button>`;
    textContainer.innerHTML = html;

    const saveBtn = textContainer.querySelector("#moran-save-preset-btn");
    saveBtn.onclick = async () => {
        saveBtn.innerHTML = "⏳ 正在保存...";
        saveBtn.disabled = true;
        saveBtn.style.opacity = "0.7";
        
        // 【核心修复 1】保存时，过滤掉所有负向提示词，只存正向
        const filteredPrompts = {};
        for (const [k, v] of Object.entries(currentRecordPrompts)) {
            if (!k.includes("负向") && !k.toLowerCase().includes("negative")) {
                filteredPrompts[k] = v;
            }
        }

        const defaultName = "预设_" + new Date().toLocaleTimeString().replace(/:/g, "-");
        
        try {
            const res = await fetch("/moran/save_preset", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: defaultName, prompts: filteredPrompts })
            });
            const data = await res.json();
            
            if (data.status === "success") {
                saveBtn.innerHTML = "✅ 保存成功！";
                saveBtn.style.background = "rgba(74,222,128,0.4)";
                saveBtn.style.color = "#fff";
                setTimeout(() => {
                    saveBtn.innerHTML = "💾 存入库 (持久化)";
                    saveBtn.style.background = "rgba(139, 92, 246, 0.4)";
                    saveBtn.disabled = false;
                    saveBtn.style.opacity = "1";
                }, 2000);
            } else {
                saveBtn.innerHTML = "❌ 失败：" + (data.msg || "未知错误");
                saveBtn.style.background = "rgba(239,68,68,0.4)";
                saveBtn.disabled = false;
                saveBtn.style.opacity = "1";
            }
        } catch (e) {
            saveBtn.innerHTML = "❌ 网络请求失败";
            saveBtn.style.background = "rgba(239,68,68,0.4)";
            saveBtn.disabled = false;
            saveBtn.style.opacity = "1";
        }
    };
}

function applyPresetToNode(prompts) {
    const nodes = app.graph._nodes;
    let targetNode = null;
    
    for (let n of nodes) {
        if (n.title && (n.title.includes("六区") || n.title.includes("预设"))) {
            targetNode = n;
            break;
        }
    }

    if (!targetNode) {
        alert("❌ 画布上没有找到标题包含 '六区' 的节点！请先添加节点。");
        return;
    }

    if (!targetNode.widgets) {
        alert("❌ 找到节点了，但节点上没有可填写的输入框。");
        return;
    }

    let textWidgets = targetNode.widgets.filter(w => w.value !== undefined && typeof w.value === 'string');
    let filledCount = 0;
    let usedIndices = new Set();

    for (let key in prompts) {
        let displayName = key.split('->')[1]?.trim() || key;
        
        // 【核心修复 2】如果包含负向提示词，直接跳过，绝不占用节点坑位！
        if (displayName.includes("负向") || displayName.includes("negative") || key.includes("负向") || key.toLowerCase().includes("negative")) {
            continue;
        }

        let text = prompts[key];
        let matched = false;
        
        for (let i = 0; i < textWidgets.length; i++) {
            if (usedIndices.has(i)) continue;
            
            let w = textWidgets[i];
            let wName = (w.name || "").toLowerCase();
            let wLabel = (w.label || "").toLowerCase();

            let isMatch = false;
            if (displayName.includes("全局环境") && (wName.includes("env") || wName.includes("global") || wLabel.includes("环境"))) isMatch = true;
            if (displayName.includes("左侧") && (wName.includes("left") || wLabel.includes("左侧"))) isMatch = true;
            if (displayName.includes("中部") && (wName.includes("mid") || wName.includes("center") || wLabel.includes("中部"))) isMatch = true;
            if (displayName.includes("右侧") && (wName.includes("right") || wLabel.includes("右侧"))) isMatch = true;
            if (displayName.includes("全局透视") && (wName.includes("camera") || wLabel.includes("透视"))) isMatch = true;
            if (displayName.includes("风格") && (wName.includes("style") || wLabel.includes("风格"))) isMatch = true;

            if (isMatch) {
                w.value = text;
                usedIndices.add(i);
                filledCount++;
                matched = true;
                break;
            }
        }

        // 兜底逻辑
        if (!matched) {
            for (let i = 0; i < textWidgets.length; i++) {
                if (!usedIndices.has(i)) {
                    textWidgets[i].value = text;
                    usedIndices.add(i);
                    filledCount++;
                    break;
                }
            }
        }
    }

    targetNode.setDirtyCanvas(true, true);
    
    if (filledCount > 0) {
        alert(`✅ 成功将 ${filledCount} 个正向字段填入了节点！(负向词已被自动忽略)`);
    } else {
        alert("❌ 节点里没有空余的文本框可以填入。");
    }
}

async function renderPresets() {
    const listContainer = galleryWin.querySelector("#moran-preset-list");
    listContainer.innerHTML = "<div style='color:#888; font-size:12px; text-align:center; margin-top:20px;'>读取中...</div>";
    
    try {
        const res = await fetch("/moran/get_presets");
        const presets = await res.json();
        
        if (presets.length === 0) { 
            listContainer.innerHTML = "<div style='color:#888; font-size:12px; text-align:center; margin-top:20px;'>暂无本地预设</div>"; 
            return; 
        }
        
        listContainer.innerHTML = "";
        presets.forEach((preset, index) => {
            const itemDiv = document.createElement("div");
            itemDiv.className = "moran-preset-item";
            
            const nameRow = document.createElement("div");
            nameRow.style.display = "flex"; nameRow.style.justifyContent = "space-between";
            const nameSpan = document.createElement("span");
            nameSpan.className = "moran-preset-name"; 
            nameSpan.innerText = preset.name;
            
            const delBtn = document.createElement("button");
            delBtn.className = "moran-del-btn"; 
            delBtn.innerHTML = "✖"; 
            delBtn.style.opacity = "1"; 
            delBtn.onclick = async () => {
                if (!confirm("确定删除此预设吗？")) return;
                const fd = new FormData();
                fd.append("name", preset.name);
                await fetch("/moran/delete_preset", { method: "POST", body: fd });
                renderPresets(); 
            };
            nameRow.appendChild(nameSpan); nameRow.appendChild(delBtn);
            
            const btnRow = document.createElement("div");
            btnRow.style.display = "flex"; btnRow.style.gap = "5px";
            
            const previewBtn = document.createElement("button");
            previewBtn.className = "moran-btn"; previewBtn.innerText = "预览"; previewBtn.style.flex = "1";
            previewBtn.onclick = () => {
                renderDetail({ filename: "预览图", subfolder: "", prompts: preset.prompts });
                galleryWin.querySelector("#moran-detail-img-container").innerHTML = `<div style="color:#888;">预设已加载，请复制或发送给节点</div>`;
            };
            
            const applyBtn = document.createElement("button");
            applyBtn.className = "moran-btn"; applyBtn.innerText = "🚀 填入节点"; applyBtn.style.flex = "1";
            applyBtn.style.background = "rgba(74,222,128,0.2)"; applyBtn.style.color = "#4ade80";
            applyBtn.onclick = () => applyPresetToNode(preset.prompts);
            
            btnRow.appendChild(previewBtn); btnRow.appendChild(applyBtn);
            
            itemDiv.appendChild(nameRow);
            itemDiv.appendChild(btnRow);
            listContainer.appendChild(itemDiv);
        });
    } catch (e) {
        listContainer.innerHTML = "<div style='color:red; font-size:12px; text-align:center; margin-top:20px;'>读取预设失败</div>";
    }
}

app.registerExtension({
    name: "MoRan.SixDomainViewer",
    async beforeRegisterNodeDef(nodeType, nodeData, app) {
        if (nodeData.name !== "MoRanSixDomainNode") return;
        
        const onNodeCreated = nodeType.prototype.onNodeCreated;
        nodeType.prototype.onNodeCreated = function () {
            const r = onNodeCreated ? onNodeCreated.apply(this, arguments) : undefined;
            this.addWidget("button", "📚 打开墨染历史图库", null, () => openGallery());
            return r;
        };

        const onExecuted = nodeType.prototype.onExecuted;
        nodeType.prototype.onExecuted = function (message) {
            if (onExecuted) onExecuted.apply(this, arguments);
            
            this.cached_images = message.images;
            this.cached_prompts = message.prompts[0];

            if (message.images && message.images.length > 0) {
                const imgUrl = `/view?filename=${encodeURIComponent(message.images[0].filename)}&type=${message.images[0].type}&subfolder=${encodeURIComponent(message.images[0].subfolder)}`;
                
                let nodeImage = this.widgets?.find(w => w.name === "preview_image");
                if (!nodeImage) {
                    const imgEl = document.createElement("img");
                    imgEl.style.cssText = "width: 100%; border-radius: 6px; margin-top: 5px; cursor: zoom-in;";
                    imgEl.onclick = () => openGallery();
                    nodeImage = this.addDOMWidget("preview_image", "img", imgEl, { serialize: false });
                }
                nodeImage.element.src = imgUrl;
                
                if (this.widgets) {
                    const sameWidgets = this.widgets.filter(w => w.name === "preview_image");
                    if (sameWidgets.length > 1) {
                        for(let i=0; i<sameWidgets.length - 1; i++) {
                            const idx = this.widgets.indexOf(sameWidgets[i]);
                            if (idx > -1) this.widgets.splice(idx, 1);
                        }
                    }
                }
                
                this.setSize([this.size[0], this.computeSize()[1]]); 
            }

            if (message.auto_show ? message.auto_show[0] : true) {
                openGallery();
            }
        };
    }
});