const tabs = document.querySelector(".tab");
const contents = document.querySelector(".content");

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
}