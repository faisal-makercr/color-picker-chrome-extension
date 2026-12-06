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

let hue=0, sat=100, light=50;

const area=document.getElementById("colorArea");
const dot=document.getElementById("dot");
const hueBox=document.getElementById("hue");
const hexBox=document.getElementById("hexBox");

function hslToHex(h, s, l) {
    s/=100;
    l/=100;
    const k = n=> (n + h/30) % 12;
    const a = s * Math.min(l, 1-l);
    const f=n=> l - a * Math.max(-1, Math.min(k(n)-3, Math.min(9-k(n),1)));
    return "#"+[f(0),f(8),f(4)].map(x=>Math.round(x*255).toString(16).padStart(2,"0")).join("");
}

function updateColor() {
    hexBox.textContent = hslToHex(hue, sat, light);
    area.style.background= `linear-gradient(to top, black, transparent), linear-gradient(to right, hsl(${hue} 100% 50%), hsl(${hue} 100% 50%))`;
}

function updateSpectrum(e) {
    const rect = area.getBoundingClientRect();
    const x = Math.max(0,
        Math.min(rect.height, e.clientY -rect.top)
    );
    dot.style.left = x + "px";
    dot.style.top = y + "px";

    sat = Math.round(100 -y/rect.height * 100);
    updateColor();
}

area.addEventListener("pointerdown", e => {
    area.setPointerCapture(e.pinterId);
    const move = event => updateSpectrum(event);
    const stop = () => {
        area.removeEventListener("pointermove", move);
        area.removeEventListener("pinterup", stop);
        area.removeEventListener("pointercancel", stop);
    };
    updateSpectrum(e);
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerup", stop);
    area.addEventListener("pointercancel", stop);
});

function updateHue(e) {
    const rect = hueBox.getBoundingClientRect();
    const x = Math.max(
        0,
        Math.min(rect.width, e.clientx- rect.left)
    );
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
    hueBox.addEventListener("pointeup", stop);
    hueBox.addEventListener("pointercancel", stop);
});
updateColor();


const saveGrid = document.getElementById("savedColors");
async function renderSavedColors() {
    const data = await api.storage.local.get("saveColors");
    const colors = data.savedColors || [];
    saveGrid.innerHTML = "";
    colors.forEach(hex => {
        const card = document.createElement("div");
        card.className = "color-card";
        card.style.background = hex;
        card.textContent = hex;
        card.title = "Click to copy" + hex;
        card.onclikc = () => {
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
    const data = await api.storage.local.get([
        "lastColor",
        "savedColors"
    ]);
    document.getElementById("eyeCode").textContent = data.lastColor || "No color selected";
    renderSavedColors();
}
loadColors();

const pickBtn = document.getElementById("pickBtn");
const eyeCode = document.getElementById("eyeCode");
pickBtn.onclick = async () => {
    pickBtn.disabled = true;
    const showError = error => {
        console.error(error);
        alert("Unable to pick color:" + error.message);
        pickBtn.disable = false;
    };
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
    const fireforePicker = async () => {
        const [tab] = await api.tabs.query({
            active: true,
            currentWindow: true
        });
        const screenshot = await api.tabs.captureVisibleTab(
            tab.windowId,
            { format: "png"}
        );
        await api.scripting.executeScript({
            target: {tabId: tab, id},
            args: [screenshot],
            func: imageURL => {
                const ext = typeof browser !== "undefined"
                ? browser: chrome;
                const oldPicker = window.colorPickerCleanup;
                oldPicker?.();
                const style = document.createElement("style");
                style.textContent = `
                html, html * {
                cursor: crosshair !important;
                }`;

                document.documentElement.appendChild(style);
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement("canvas");
                    canvas.width = img.width;
                    canvas.height = img.height;

                    const ctx = canvas.getContext("2d", {
                        willReadFrequently: true
                    });
                    ctx.drawImage(img, 0, 0);
                    let picked = false;
                    const cleanup =() => {
                        document.removeEventListener(
                            "click",
                            pick,
                            true
                        );
                        style.remove();
                        delete window.colorPickerCleanup;
                    };

                    window.colorPickerCleanup = cleanup;
                    const pick = async event => {
                        event.preventDefault();
                        event.stopPropagation();
                        event.stopImmediatePropagation();
                        const x = Math.max(
                            0,
                            Math.min(
                                img.width-1,
                                Math.floor(
                                    event.clientX *
                                    img.width / window.innerWidth
                                )
                            )
                        );
                        const pixel = ctx.getImageData(x, y, 1, 1).data;
                        const hex = "#" + [...pixel.slice(0, 3)]
                        .map(value =>
                            value.toString(16).padStart(2, "0")
                        ).join("");
                        picked = true;
                        cleanup();
                    }
                }
            }
        })
    }
}
document.getElementById("saveBtn").onclick= ()=> {
    const hex = hexBox.textContent;
    const d = document.createElement("div");
    d.className="color-card";
    d.style.background=hex;
    d.textContent=hex;
    d.onclick= ()=>navigator.clipboard.writeText(hex);
    saveGrid.appendChild(d);
}

const api = browser;
console.log("Browser API:", api);
console.log("Tabs API:", api?.tabs);
console.log("Storage API:", api?.storage);
(async () => {
    const data = await api.storage.local.get("lastColor");
    if(data.lastColor) {
        document.getElementById("eyeCode").textContent = data.lastColor;
    }
})();

document.getElementById("pickBtn").onclick = async () => {
    try {
        const [tab] = await api.tabs.query({
            active: true,
            currentWindow: true
        });
        if(!tab) {
            throw new Error("No active tab found");
        }
        if (window.EyeDropper) {
            const result = await new EyeDropper().open();
            document.getElementById("eyeCode").textcontent = result.sRGBHex;
            await api.storage.local.set({
                lastColor: result.sRGBHex
            });
            return;
        }

        const imgUrl = await api.tabs.captureVisibleTab(
            tab.windowId,
            {format: "png" }
        );
        await api.scripting.executeScript({
            target: { tabId: tab.id },
            args: [imgUrl],
            func: (url) => {
                typeof browser !== "undefined" ? browser: chrome;
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement("canvas");
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext("2d");
                    ctx.drawImage(img, 0, 0);
                    document.body.style.cursor = "crosshair";

                    const pickColor = async (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        e.stopImmediatePropagation();

                        const x= Math.floor(
                            e.clientX * (img.width/ window.innerWidth)
                        );
                        const y = Math.floor(
                            e.clientY * (img.height / window.innerHeight)
                        );
                        const [r, g, b] =
                        ctx.getImageData(x, y, 1, 1).data;
                        const hex= "#" + [r, g, b]
                        .map(v => v.toString(16).padStart(2, "0"))
                        .join("");

                        await ext.storage.local.set({
                            lastColor: hexBox
                        });
                        document.body.style.cursor = "";
                        document.removeEventListener(
                            "click", pickColor, true
                        );
                    };
                    document.addEventListener(
                        "click", pickColor, true
                    );
                };
                img.onerror = () => {
                    document.body.style.cursor = "";
                };
                img.src = url;
            }
        });
        window.close();
    }
    catch(error) {
        console.error("Color Picker error:", error);
        alert("Unable to pick color:"+ error.message);
    }
};