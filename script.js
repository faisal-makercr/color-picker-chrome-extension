const tabs = document.querySelectorAll(".tab");
const contents = document.querySelectorAll(".content");

tabs.forEach(t=>{
    t.onclick = () =>{
        tabs.forEach(x=>x.classList.remove("active"));
        contents.forEach(c=>c.classList.remove("active"));
        t.classList.add("active");
        document.getElementById("tab"+t.dataset.tab).classList.add("active");
    }
})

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
    const hex=hslToHex(hue, sat, light);
    hexBox.textContent = hex;
    area.style.background= `linear-gradient(to top, black, transparent), linear-gradient(to right, hsl(${hue} 100% 50%), hsl(${hue} 100% 50%))`;
}
area.onmousedown=e=> {
    const r=area.getBoundingClientRect();
    function move(ev) {
        let x=Math.max(0, Math.min(r.width, ev.clientX-r.left));
        
        
        let y=Math.max(0,Math.min(r.height,ev.clientY-r.top));
        dot.style.left=x+"px";
        dot.style.top=y+"px";
        sat=Math.round((x/r.width)*100);
        light=Math.round(100-(y/r.height)*100);
        updateColor();
    }
    move(e);
    onmousemove=move;
    onmouseup=()=>onmousemove=null
}

hueBox.onmousedown=e=> {
    const r=hueBox.getBoundingClientRect();
    function move(ev) {
        let x= Math.max(0, Math.min(r.width, ev.clientX-r.left));
        hue  = Math.round((x/r.width*360));
        updateColor()
    }
    move(e);
    onmousemove = move;
    onmouseup= () => onmousemove= null;
}
const saveGrid = document.getElementById("savedColors");
document.getElementById("saveBtn").onclick= ()=> {
    const hex = hexBox.textContent;
    const d = document.createElement("div");
    d.className="color-card";
    d.style.background=hex;
    d.textContent=hex;
    d.onclick= ()=>navigator.clipboard.writeText(hex);
    saveGrid.appendChild(d);
}
document.getElementById("pickBtn").onclick=async()=> {
    try {
        const tool = new EyeDropper();
        const result = await tool.open();
        document.getElementById("eyeCode").textContent = result.sRGBHex;
    }
    catch(err) {
        console.log("EyeDropper Unavailable or canceled");
    }
};
const api = typeof browser !== "undefined" ? browser : chrome;
api.storage.local.get("lastPickerColor", (data)=> {
    if (data.lastPickedColor) {
        document.getElementById("eyeCode").textContent = data.lastPickedColor;
    }
});

document.getElementById("pickBtn").onclick = async () => {
    if(window.EyeDropper) {}
}