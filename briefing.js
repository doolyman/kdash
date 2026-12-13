/* 명시적 버튼 요청만 발송. GitHub 게시 페이지에는 비밀 키·PC 주소를 넣지 않는다. */
(()=>{
  const button=document.getElementById("tele"),message=document.getElementById("teleMsg");
  if(!button)return;
  let active=false,timer=null,serverReady=false,seenFinish=null;
  const unavailable="텔레그램 분석·발송은 PC에서 실행 중인 대시보드에서 사용할 수 있습니다. 현재 모바일 게시 페이지에는 PC 실행 연결이 없습니다.";
  function show(s){
    active=!!s.running;
    button.disabled=active||!!s.updating;
    button.setAttribute("aria-busy",active?"true":"false");
    button.dataset.state=s.ok===false?"error":"";
    const text=active?(s.message||"분석·발송 중"):s.message||"최신 통계·뉴스 텔레그램 발송";
    button.title=text;message.textContent=text;
    const refresh=document.getElementById("upd");
    if(refresh)refresh.disabled=active||!!s.updating;
  }
  async function poll(initial=false){
    clearTimeout(timer);
    try{
      const response=await fetch("/api/telegram",{cache:"no-store"});
      if(!response.ok)throw Error();
      const s=await response.json();serverReady=true;show(s);
      if(initial)seenFinish=s.finished;
      if(!initial&&s.finished&&s.finished!==seenFinish){
        seenFinish=s.finished;
        window.alert(s.message);
      }
      if(s.running||s.updating)timer=setTimeout(()=>poll(),1500);
    }catch(e){
      if(active){message.textContent="PC 연결 확인 중";timer=setTimeout(()=>poll(),3000)}
      else serverReady=false;
    }
  }
  button.onclick=async()=>{
    if(active)return;
    if(window.KD_ENC||!location.protocol.startsWith("http")){window.alert(unavailable);return}
    if(!serverReady){await poll(true);if(!serverReady){window.alert("PC에서 open_dashboard.bat를 실행한 뒤 이용해주세요.");return}}
    active=true;button.disabled=true;button.setAttribute("aria-busy","true");
    try{
      // 화면 선택일과 관계없이 서버가 최신 자료를 다시 확인한다.
      const response=await fetch("/api/telegram",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});
      const result=await response.json();
      if(!response.ok||!result.accepted){const error=Error(result.error||"발송을 시작하지 못했습니다.");error.confirmed=true;throw error}
      message.textContent="최신 통계 확인·분석 시작";await poll();
    }catch(e){
      if(!e.confirmed){
        message.textContent="요청 전달 여부를 확인 중입니다. 이미 분석·발송이 시작됐을 수 있습니다.";
        window.alert(message.textContent);timer=setTimeout(()=>poll(),1500);return;
      }
      active=false;button.disabled=false;button.setAttribute("aria-busy","false");button.dataset.state="error";
      message.textContent=e.message||"PC 연결을 확인해주세요.";window.alert(message.textContent);
    }
  };
  if(window.KD_ENC){button.title=unavailable;return}
  if(location.protocol.startsWith("http"))poll(true);
})();
