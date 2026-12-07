const isFirefox = typeof browser !== "undefined";
const api = isFirefox ? browser : chrome;

const tabs = document.querySelectorAll(".tab");
const contents = document.querySelectorAll(".content");

tabs.forEach(tab=>{
    tab.onclick = () =>{
        tabs.forEach(item=> item.classList.remove("active"));
        contents.forEach(item=> item.classList.remove("active"));
        tab.classList.add("active");
        document.getElementById("tab"+tab.dataset.tab).classList.add("active");
    };
});

let hue=0, sat=100, val=50;

const area=document.getElementById("colorArea");
const dot=document.getElementById("dot");
const hueBox=document.getElementById("hue");
const hexBox=document.getElementById("hexBox");

function hsvToHex(h, s, v) {
    s/=100;
    v/=100;
    const k = n=> (n + h/60) % 6;
    const f = n => v- v * s * Math.max(0, Math.min(k(n), 4 -k(n),1));
    return "#"+[f(5),f(3),f(1)].map(x=>Math.round(x*255).toString(16).padStart(2,"0")).join("");
}

function updateColor() {
    hexBox.textContent = hsvToHex(hue, sat, val);
    area.style.background= `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hue} 100% 50%))`;
}

function updateSpectrum(e) {
    const rect = area.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    dot.style.left = x + "px";
    dot.style.top = y + "px";

    sat = Math.round(x / rect.width * 100);
    val = Math.round(100 -y / rect.height * 100);
    updateColor();
}

area.addEventListener("pointerdown", e => {
    area.setPointerCapture(e.pointerId);
    const move = event => updateSpectrum(event);
    const stop = () => {
        area.removeEventListener("pointermove", move);
        area.removeEventListener("pointerup", stop);
        area.removeEventListener("pointercancel", stop);
    };
    updateSpectrum(e);
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerup", stop);
    area.addEventListener("pointercancel", stop);
});

function updateHue(e) {
    const rect = hueBox.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX- rect.left));
    hue = Math.round(x / rect.width* 360);
    updateColor();
    }


hueBox.addEventListener("pointerdown", e=> {
    hueBox.setPointerCapture(e.pointerId);
    const move= event => updateHue(event);
    const stop = () => {
        hueBox.removeEventListener("pointermove", move);
        hueBox.removeEventListener("pointerup", stop);
        hueBox.removeEventListener("pointercancel", stop);
    };
    updateHue(e);
    hueBox.addEventListener("pointermove", move);
    hueBox.addEventListener("pointerup", stop);
    hueBox.addEventListener("pointercancel", stop);
});
updateColor();


const saveGrid = document.getElementById("savedColors");
async function renderSavedColors() {
    const data = await api.storage.local.get("savedColors");
    const colors = data.savedColors || [];
    saveGrid.innerHTML = "";
    colors.forEach(hex => {
        const card = document.createElement("div");
        card.className = "color-card";
        card.style.background = hex;
        card.textContent = hex;
        card.title = "Click to copy" + hex;
        card.onclick = () => {
            navigator.clipboard.writeText(hex);
        };
        saveGrid.appendChild(card);
    });
}

document.getElementById("saveBtn").onclick = async () => {
    const hex = hexBox.textContent;
    const data = await api.storage.local.get("savedColors");
    const colors = data.savedColors || [];
    const updatedColors = [
        hex,
        ...colors.filter(color => color !== hex)
    ];
    await api.storage.local.set({
        savedColors: updatedColors
    });
    renderSavedColors();
};

async function loadColors() {
    const data = await api.storage.local.get("lastColor");
    eyeCode.textContent = data.lastColor || "No color selected";
    renderSavedColors();
}
loadColors();

const pickBtn = document.getElementById("pickBtn");
const eyeCode = document.getElementById("eyeCode");

api.storage.onChanged.addListener((changes, areaName) => {
    if(areaName === "local" && changes.lastColor) {
        eyeCode.textContent = changes.lastColor.newValue || "No color selected";
    }
});

pickBtn.onclick = async () => {
    pickBtn.disabled = true;

    const savePickedColor = async hex => {
        await api.storage.local.set ({
            lastColor: hex
        });
        eyeCode.textContent = hex;
    };

    const nativePicker = async () => {
        const result = await new EyeDropper().open();
        await savePickedColor(result.sRGBHex);
    };

    const firefoxPicker = async () => {
        const [tab] = await api.tabs.query({
            active: true,
            currentWindow: true
        });
        const screenshot = await api.tabs.captureVisibleTab(tab.windowId,{ format: "png"});
        await api.scripting.executeScript({
            
            target: {tabId: tab.id},
            args: [screenshot],
            func: imageURL => {
                const ext = typeof browser !== "undefined" && browser? browser:chrome;

                const oldPicker = window.colorPickerCleanup;
                oldPicker && oldPicker();
                
                const style = document.createElement("style");
                style.textContent = "html, html * {cursor: crosshair !important;}";

                document.documentElement.appendChild(style);
                const hint = document.createElement("div");
                hint.textContent = "Click somewher to pick its color | Esc or right-click to cancel";
                hint.style.cssText =`
                position:fixed;
                top: 16px;
                left:50%;
                transform:translateX(-50%);
                z-index: 2147483647;
                padding: 10px 16px;
                background: #222;
                color: #fff;
                border-radius: 8px;
                font: 14px sans-serif;
                pointer-events: None;`;

                document.documentElement.appendChild(hint);

                const img = new Image();
                let ctx = null;
                const cleanup = () => {
                    document.removeEventListener("click, pick, true");
                    document.removeEventListener("keydown", cancel, true);
                    document.removeEventListener("contextmenu", cancel, true);
                    window.removeEventListener("scroll", cleanup, true);
                    window.removeEventListener("resize", cleanup);
                    style.remove();
                    hint.remove();
                    delete window.colorPickerCleanup;
                    ["keydown", "contextmenu"].forEach(type => {
                        document.addEventListener(type, e => {
                            const cancelIt = type === "contextmenu" || e.key === "Escape";
                            cancelIt && e.preventDefault();
                            cancelIt && cleanup();
                        }, true);
                    });
                };
                const cancel = event => {
                    if(event.type === "keydown" && event.key !== "Escape") 
                        return;
                    event.preventDefault();
                    event.stopPropagation();
                    cleanup();
                };

                const pick = async event => {
                    event.preventDefault();
                    event.stopPropagation();
                    event.stopImmediatePropagation();

                    const x = Math.max(0, Math.min(img.width-1, Math.floor(event.clientX * img.width / window.innerWidth)));
                    const y = Math.max(0, Math.min(img.height - 1, Math.floor(event.clientY * img.height / window.innerHeight)));

                    const pixel = ctx.getImageData(x, y, 1, 1).data;
                    const hex = "#" + [...pixel.slice(0, 3)]
                    .map(value => value.toString(16).padStart(2, "0")).join("");
                    alert("Final Hex: "+hex);
                    cleanup();
                const toast = document.createElement("div");
                const heading = document.createElement("div");
                heading.textContent = "Color Picked";
                heading.style.cssText="font-size:12px;color:#aaa; margin-bottom:10px;";
                const row = document.createElement("div");
                row.style.cssText = "display.:flex;align-items:center;gap:12px;";
                const preview = document.createElement("div");
                preview.style.cssText =`
                width:40px;
                height:40px;
                border-radius:8px;
                border:1px solid $555;
                `;
                preview.style.backgroundColor = hex;
                const code= document.createElement("span");
                code.textContent = hex.toUpperCase();
                code.style.cssText = "font-size:21px;font-weight:bold;";
                row.appendChild(preview);
                row.appendChild(code);
                toast.appendChild(heading);
                toast.appendChild(row);
                toast.style.cssText = `
                         position: fixed;
                         bottom: 20px;
                         right: 20px;
                         z-index: 2147483647;
                         padding: 12px 18px;
                         background: #1a1a1a;
                         color: white;
                         border-radius: 8px;
                         box-shadow: 0 8px 30px rgba(0,0,0,0.4);
                         font-family: sans-serif;
                         pointer-events: none;
                         animation: fadeIn 0.25s ease;
                    `;
                document.documentElement.appendChild(toast);
                setTimeout(() => toast.remove(), 2000);
                };
                img.onload = () => {
                    hint.textContent = "Screenshot loaded! Click a color now. for canceling refresh the page";
                     const canvas = document.createElement("canvas");
                     canvas.width = img.width;
                     canvas.height = img.height;
                     ctx = canvas.getContext("2d", {willReadFrequently:true});
                     ctx.drawImage(img, 0, 0);
                     window.colorPickerCleanup = cleanup;
                     document.addEventListener("keydown", cancel, true);
                     document.addEventListener("contextmenu", cancel, true);
                     window.addEventListener("scroll", cleanup, true);
                     window.addEventListener("resize", cleanup);
                     document.addEventListener("click", pick, true);
                };
                img.onerror = () => {
                    hint.textContent = "Error: Screenshot image failed to load!";
                    console.error("Screenshot could not be loaded.");
                };
                img.src = imageURL;
            }
        });
        window.close();
    };
    
    const runPicker = () =>
        typeof EyeDropper !== "undefined"? nativePicker(): firefoxPicker();
    runPicker().catch(error => {
        console.error(error);
        alert("Unable to pick color: " + error.message);
    }).finally(() => {
        pickBtn.disabled = false;
    });
};