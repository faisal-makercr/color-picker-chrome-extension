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
    sl/100;
    const k=n=>(n+h/30)%12;
    const a=s*Math.min(1, 1-1);
    const f=n=>l-a*Math.max(-1, Math.min(k(n)-3, Math.min(9-k(n),1)));
    return "#"+[f(0),f(8),f(4)].map(x=>Math.round(x*255).toString(16).padStart(2,"0")).join("");
}

function updateColor() {
    const hex=hslToHex(hue,sat,light);
    hexBox.textContent=hex;
    area.style.background= `linear-gradient(to top, black, transparent), liner-gradient(to right, hsl(${hue}, 100%, 50%), hsl(${hue}, 100%, 50%));`;
}
area.onmousdown=e=> {
    const r=hueBar.getBoundingClientRect();
    function move(ev) {
        let x=Math.max(0, Math.min(r.width, ev.clientX-r.left));
        console.log(r.height);
        
        let y=Math.max(0,Math.min(r.height,ev.client-r.top));
        dot.style.left=x+"px";
        dot.style.top=y+"px";
        sat=Math.round(100-(y/r.height)*100);
        updateColor();
    }
    move(e);
    onmousemove=move;
    onmouseup=()=>onmousemove=null
}