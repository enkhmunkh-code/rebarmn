const BAR_LENGTH = 12000; // 12м
const WEIGHT_PER_M = {10:0.617,12:0.888,14:1.21,16:1.58,18:2,20:2.47,22:2.98,25:3.85,28:4.83,32:6.31,36:7.99,40:9.87};

function formatNumber(num){return num.toLocaleString('mn-MN');}

// Нэг мөр нэмэх
function addRow() {
  const table = document.getElementById("input-rows");
  const row = document.createElement("tr");
  row.innerHTML = `
    <td>
      <select class="diameter">
        <option value="10">Φ10</option>
        <option value="12">Φ12</option>
        <option value="14">Φ14</option>
        <option value="16">Φ16</option>
        <option value="18">Φ18</option>
        <option value="20">Φ20</option>
        <option value="22">Φ22</option>
        <option value="25">Φ25</option>
        <option value="28">Φ28</option>
        <option value="32">Φ32</option>
        <option value="36">Φ36</option>
        <option value="40">Φ40</option>
      </select>
    </td>
    <td><input type="number" class="length" placeholder="мм"></td>
    <td><input type="number" class="count" placeholder="тоо"></td>
    <td><button class="remove" onclick="this.parentElement.parentElement.remove()">❌</button></td>
  `;
  table.appendChild(row);
}

// Хуудас нээгдэхэд нэг мөр автоматаар нэмэх
window.onload = addRow;

// Heuristic + DP + Reuse зөвхөн нэг диаметр дээр
function cutOptimized(lengthsWithDiam){
  lengthsWithDiam.sort((a,b)=>b.length-a.length);
  let bars = [];
  while(lengthsWithDiam.length>0){
    let remaining = BAR_LENGTH;
    let currentBar = [];
    let used = Array(lengthsWithDiam.length).fill(false);

    for(let i=0;i<lengthsWithDiam.length;i++){
      if(!used[i] && lengthsWithDiam[i].length<=remaining){
        currentBar.push(lengthsWithDiam[i]);
        remaining -= lengthsWithDiam[i].length;
        used[i]=true;
      }
    }

    let dp = Array(remaining+1).fill(null);
    dp[0]=[];
    for(let i=0;i<lengthsWithDiam.length;i++){
      if(used[i]) continue;
      let len = lengthsWithDiam[i].length;
      for(let j=remaining;j>=len;j--){
        if(dp[j-len]!==null && dp[j]===null){
          dp[j] = dp[j-len].concat([i]);
        }
      }
    }

    let bestSum=0;
    for(let s=remaining;s>=0;s--){
      if(dp[s]!==null){bestSum=s;break;}
    }

    if(bestSum>0){
      let selectedIdx=dp[bestSum];
      selectedIdx.sort((a,b)=>b-a);
      for(let idx of selectedIdx){
        currentBar.push(lengthsWithDiam[idx]);
        used[idx]=true;
      }
      remaining -= bestSum;
    }

    for(let i=lengthsWithDiam.length-1;i>=0;i--){
      if(used[i]) lengthsWithDiam.splice(i,1);
    }

    bars.push({cuts:currentBar,leftover:remaining});
  }
  return bars;
}

// Тооцоолол
function calculate(){
  const diameters = document.querySelectorAll(".diameter");
  const lengths = document.querySelectorAll(".length");
  const counts = document.querySelectorAll(".count");

  let requests = [];
  for(let i=0;i<diameters.length;i++){
    const d=parseInt(diameters[i].value);
    const l=parseInt(lengths[i].value);
    const c=parseInt(counts[i].value);
    if(!isNaN(d)&&!isNaN(l)&&!isNaN(c)){
      for(let k=0;k<c;k++) requests.push({diameter:d,length:l});
    }
  }

  if(requests.length===0){
    document.getElementById("result").innerHTML="<p style='color:red; font-weight:bold'>Өгөгдөл оруулна уу!</p>";
    return;
  }

  const diamGroups = {};
  requests.forEach(r=>{
    if(!diamGroups[r.diameter]) diamGroups[r.diameter]=[];
    diamGroups[r.diameter].push(r);
  });

  let bars = [];
  for(let d in diamGroups){
    let groupBars = cutOptimized(diamGroups[d]);
    bars.push(...groupBars);
  }

  let resultHTML="<table><tr><th>Бар</th><th>Таслалт</th><th>Үлдэгдэл</th></tr>";
  bars.forEach((bar,idx)=>{
    resultHTML+=`<tr><td>Бар #${idx+1}</td><td>${bar.cuts.map(c=>`Φ${c.diameter} ${formatNumber(c.length)}`).join(", ")}</td><td>${formatNumber(bar.leftover)}</td></tr>`;
  });
  resultHTML+="</table>";

  let totalBarsByDiameter = {};
  let totalWeightByDiameter = {};
  bars.forEach(bar=>{
    bar.cuts.forEach(c=>{
      if(!totalBarsByDiameter[c.diameter]) totalBarsByDiameter[c.diameter]=0;
      totalBarsByDiameter[c.diameter]++;
      if(!totalWeightByDiameter[c.diameter]) totalWeightByDiameter[c.diameter]=0;
      totalWeightByDiameter[c.diameter]+=(BAR_LENGTH/1000)*WEIGHT_PER_M[c.diameter];
    });
  });

  for(let d in totalBarsByDiameter){
    resultHTML+=`<div class="result-card"><b>Φ${d}:</b> ${formatNumber(totalBarsByDiameter[d])} ширхэг, ${formatNumber(totalWeightByDiameter[d].toFixed(2))} кг (Тайралтын үлдэгдэл: ${formatNumber(bars.reduce((sum,b)=>sum+b.leftover,0))} кг)</div>`;
  }

  document.getElementById("result").innerHTML=resultHTML;
}
