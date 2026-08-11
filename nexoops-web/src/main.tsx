import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import * as signalR from '@microsoft/signalr';
import { Activity, AlertTriangle, ArrowUpRight, Bell, Boxes, CheckCircle2, CircleGauge, Command, Database, Gauge, LayoutDashboard, Menu, Network, Plus, Radio, Search, ServerCog, ShieldCheck, Siren, SlidersHorizontal, Sparkles, X, Zap } from 'lucide-react';
import './styles.css';

type Asset = { id:number; code:string; name:string; area:string; status:string; throughput:number; latencyMs:number; availability:number };
type Incident = { id:number; code:string; title:string; area:string; severity:string; status:string; assignedTo:string; createdAt:string };
type OpsEvent = { id:number; kind:string; message:string; area:string; value?:number; createdAt:string };
type Dashboard = { generatedAt:string; metrics:{operations:number;availability:number;latency:number;openIncidents:number}; assets:Asset[]; incidents:Incident[]; events:OpsEvent[] };

const fallback: Dashboard = {
  generatedAt:new Date().toISOString(), metrics:{operations:3158,availability:99.96,latency:49,openIncidents:2},
  assets:[
    {id:1,code:'LIM-EDGE-01',name:'Gateway Lima',area:'Integraciones',status:'Online',throughput:842,latencyMs:42,availability:99.98},
    {id:2,code:'ERP-SYNC-02',name:'Sincronizador ERP',area:'Procesos',status:'Degraded',throughput:615,latencyMs:68,availability:99.91},
    {id:3,code:'WMS-CORE-01',name:'Core de almacén',area:'Logística',status:'Online',throughput:927,latencyMs:31,availability:99.99},
    {id:4,code:'BILLING-04',name:'Motor de facturación',area:'Finanzas',status:'Online',throughput:774,latencyMs:55,availability:99.95}
  ],
  incidents:[
    {id:1,code:'INC-2048',title:'Latencia elevada en sincronización ERP',area:'Procesos',severity:'High',status:'Investigating',assignedTo:'E. Montaño',createdAt:new Date(Date.now()-1620000).toISOString()},
    {id:2,code:'INC-2047',title:'Reintentos en webhook de proveedor',area:'Integraciones',severity:'Medium',status:'Monitoring',assignedTo:'Backend',createdAt:new Date(Date.now()-7200000).toISOString()},
    {id:3,code:'INC-2044',title:'Diferencia de stock conciliada',area:'Logística',severity:'Low',status:'Resolved',assignedTo:'Operaciones',createdAt:new Date(Date.now()-28800000).toISOString()}
  ],
  events:[
    {id:1,kind:'recovery',message:'WMS recuperó su nivel normal de procesamiento',area:'Logística',value:927,createdAt:new Date(Date.now()-240000).toISOString()},
    {id:2,kind:'warning',message:'ERP Sync superó 65 ms de latencia',area:'Procesos',value:68,createdAt:new Date(Date.now()-660000).toISOString()},
    {id:3,kind:'deploy',message:'Despliegue billing-api 2.8.4 completado',area:'Finanzas',createdAt:new Date(Date.now()-1140000).toISOString()}
  ]
};

const navItems = [
  [LayoutDashboard,'Centro operativo'], [Activity,'Telemetría'], [Siren,'Incidentes'], [Boxes,'Procesos'], [Database,'Datos']
] as const;
const bars = [38,48,43,67,54,72,64,88,69,76,91,78,86,95,82,89,73,93,84,98,88,92,83,96];

function relativeTime(value:string){ const minutes=Math.max(1,Math.round((Date.now()-new Date(value).getTime())/60000)); return minutes<60?`hace ${minutes} min`:`hace ${Math.round(minutes/60)} h`; }
function statusLabel(value:string){ return ({Online:'Operativo',Degraded:'Degradado','At risk':'En riesgo',Investigating:'Investigando',Monitoring:'Monitoreando',Resolved:'Resuelto'} as Record<string,string>)[value] ?? value; }

function App(){
  const [data,setData]=useState<Dashboard>(fallback);
  const [connected,setConnected]=useState(false);
  const [active,setActive]=useState('Centro operativo');
  const [menuOpen,setMenuOpen]=useState(false);
  const [commandOpen,setCommandOpen]=useState(false);
  const [incidentOpen,setIncidentOpen]=useState(false);
  const [query,setQuery]=useState('');
  const [toast,setToast]=useState('');
  const [density,setDensity]=useState<'comfortable'|'compact'>('comfortable');

  useEffect(()=>{
    fetch('/api/dashboard').then(r=>r.ok?r.json():Promise.reject()).then(setData).catch(()=>setConnected(false));
    const connection=new signalR.HubConnectionBuilder().withUrl('/hubs/operations').withAutomaticReconnect().build();
    connection.on('connectionReady',()=>setConnected(true));
    connection.on('telemetry',(updates:Asset[])=>setData(current=>({...current,assets:current.assets.map(asset=>{
      const update=updates.find(item=>item.id===asset.id); return update?{...asset,...update}:asset;
    })})));
    connection.on('incidentCreated',(incident:Incident)=>setData(current=>({...current,incidents:[incident,...current.incidents],metrics:{...current.metrics,openIncidents:current.metrics.openIncidents+1}})));
    connection.on('incidentUpdated',(incident:Incident)=>setData(current=>({...current,incidents:current.incidents.map(item=>item.id===incident.id?incident:item)})));
    connection.on('simulation',(payload:{asset:Asset;entry:OpsEvent})=>setData(current=>({...current,assets:current.assets.map(item=>item.id===payload.asset.id?payload.asset:item),events:[payload.entry,...current.events].slice(0,12)})));
    connection.start().catch(()=>setConnected(false));
    return()=>{ void connection.stop(); };
  },[]);

  useEffect(()=>{ const onKey=(e:KeyboardEvent)=>{ if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setCommandOpen(true)} if(e.key==='Escape'){setCommandOpen(false);setIncidentOpen(false)} }; addEventListener('keydown',onKey); return()=>removeEventListener('keydown',onKey); },[]);
  useEffect(()=>{ if(!toast)return; const timer=setTimeout(()=>setToast(''),2600); return()=>clearTimeout(timer); },[toast]);

  const operations=Math.round(data.assets.reduce((sum,item)=>sum+Number(item.throughput),0));
  const avgLatency=Math.round(data.assets.reduce((sum,item)=>sum+item.latencyMs,0)/Math.max(data.assets.length,1));
  const filtered=useMemo(()=>data.incidents.filter(item=>`${item.code} ${item.title} ${item.area}`.toLowerCase().includes(query.toLowerCase())),[data.incidents,query]);

  async function simulate(kind:string){
    try{ const response=await fetch('/api/simulations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind})}); if(!response.ok) throw new Error('API no disponible'); const payload=await response.json();setData(current=>({...current,assets:current.assets.map(item=>item.id===payload.asset.id?payload.asset:item),events:[payload.entry,...current.events].slice(0,12)})); }
    catch{ const asset={...data.assets[0],status:kind==='recovery'?'Online':kind==='overload'?'Degraded':'At risk',latencyMs:kind==='recovery'?34:kind==='overload'?146:94}; setData(current=>({...current,assets:current.assets.map((item,index)=>index===0?asset:item),events:[{id:Date.now(),kind,message:kind==='recovery'?'Recuperación operativa confirmada':kind==='overload'?'Pico de carga detectado':'Degradación de red simulada',area:'Integraciones',createdAt:new Date().toISOString()},...current.events]})); }
    setToast(kind==='recovery'?'Recuperación ejecutada':'Escenario inyectado en telemetría'); setCommandOpen(false);
  }

  async function createIncident(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault(); const form=new FormData(event.currentTarget); const payload={title:form.get('title'),area:form.get('area'),severity:form.get('severity'),assignedTo:'E. Montaño'};
    try{ const response=await fetch('/api/incidents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); if(!response.ok) throw new Error('API no disponible'); const incident=await response.json();setData(current=>current.incidents.some(i=>i.id===incident.id)?current:{...current,incidents:[incident,...current.incidents]}); }
    catch{ const incident:Incident={id:Date.now(),code:`INC-${2050+data.incidents.length}`,title:String(payload.title),area:String(payload.area),severity:String(payload.severity),status:'Open',assignedTo:'E. Montaño',createdAt:new Date().toISOString()};setData(current=>({...current,incidents:[incident,...current.incidents]})); }
    setIncidentOpen(false);setToast('Incidente registrado y notificado');
  }

  return <div className={`app density-${density}`}>
    <aside className={menuOpen?'sidebar open':'sidebar'}>
      <div className="brand"><span>NX</span><div><b>NexoOps</b><small>CONTROL PLANE</small></div><button onClick={()=>setMenuOpen(false)} aria-label="Cerrar menú"><X/></button></div>
      <div className="environment"><i></i><div><small>ENTORNO</small><strong>Producción · Lima</strong></div><span>LIVE</span></div>
      <nav aria-label="Módulos de NexoOps">{navItems.map(([Icon,label])=><button key={label} className={active===label?'active':''} onClick={()=>{setActive(label);setMenuOpen(false);setToast(`${label}: vista activada`)}}><Icon/><span>{label}</span>{label==='Incidentes'&&<em>{data.metrics.openIncidents}</em>}</button>)}</nav>
      <div className="system-card"><div><ShieldCheck/><span><b>Protección activa</b><small>4 servicios verificados</small></span></div><div className="system-meter"><i></i></div><small>Última auditoría · hace 8 min</small></div>
      <div className="profile"><span>EM</span><div><b>Eduardo M.</b><small>Administrador</small></div><button aria-label="Configuración"><SlidersHorizontal/></button></div>
    </aside>

    <main>
      <header className="topbar"><button className="mobile-menu" onClick={()=>setMenuOpen(true)} aria-label="Abrir menú"><Menu/></button><div className="breadcrumb"><span>Operaciones</span><b>/</b><strong>{active}</strong></div><div className="top-actions"><button className="command-button" onClick={()=>setCommandOpen(true)}><Search/><span>Buscar o ejecutar</span><kbd>Ctrl K</kbd></button><button className="icon-btn" onClick={()=>setToast('No tienes notificaciones pendientes')} aria-label="Notificaciones"><Bell/><i></i></button><button className="new-incident" onClick={()=>setIncidentOpen(true)}><Plus/>Nuevo incidente</button></div></header>

      <section className="workspace">
        <div className="workspace-head"><div><div className="eyebrow"><Radio/> TRANSMISIÓN OPERATIVA · {connected?'CONECTADA':'MODO DEMO'}</div><h1>Todo el negocio,<br/><em>bajo control.</em></h1><p>Visibilidad en tiempo real para anticipar incidentes, coordinar equipos y mantener cada proceso crítico en movimiento.</p></div><div className="mission-clock"><small>HORA OPERATIVA · PET</small><strong>{new Date().toLocaleTimeString('es-PE',{hour:'2-digit',minute:'2-digit'})}</strong><span><i></i>{connected?'Sincronización activa':'Datos demostrativos'}</span></div></div>

        <div className="metric-grid">
          <article className="metric lime"><div><span>OPERACIONES / MIN</span><Zap/></div><strong>{operations.toLocaleString('es-PE')}</strong><p><b>↑ 12.4%</b> frente a la última hora</p><div className="micro-bars">{bars.slice(12).map((h,i)=><i key={i} style={{height:`${h}%`}}></i>)}</div></article>
          <article className="metric"><div><span>DISPONIBILIDAD</span><CheckCircle2/></div><strong>99.96<small>%</small></strong><p><b>Objetivo cumplido</b> · SLA 99.9%</p><div className="availability-ring" style={{'--value':'99.96%'} as React.CSSProperties}><span>24H</span></div></article>
          <article className="metric"><div><span>LATENCIA PROMEDIO</span><Gauge/></div><strong>{avgLatency}<small>ms</small></strong><p><b>↓ 8 ms</b> desde el último despliegue</p><div className="signal-line"><i></i><i></i><i></i><i></i><i></i></div></article>
          <article className="metric alert"><div><span>INCIDENTES ABIERTOS</span><AlertTriangle/></div><strong>{data.incidents.filter(i=>i.status!=='Resolved').length}</strong><p><b>1 prioridad alta</b> · equipo asignado</p><button onClick={()=>{setActive('Incidentes');document.querySelector('#incidents')?.scrollIntoView({behavior:'smooth'})}}>Revisar ahora <ArrowUpRight/></button></article>
        </div>

        <div className="main-grid">
          <article className="panel throughput"><header><div><small>FLUJO CONSOLIDADO</small><h2>Rendimiento del ecosistema</h2></div><div className="period"><button>1H</button><button className="active">24H</button><button>7D</button></div></header><div className="chart-meta"><strong>3.16K <span>ops/min</span></strong><p><i></i> Todas las integraciones</p></div><div className="bar-chart" aria-label="Gráfico de rendimiento de las últimas 24 horas">{bars.map((height,index)=><div key={index}><i style={{height:`${height}%`}}></i>{index%6===0&&<small>{String(index).padStart(2,'0')}:00</small>}</div>)}</div><footer><span><i className="cyan"></i>Procesadas <b>4.2M</b></span><span><i className="lime-dot"></i>Exitosas <b>99.7%</b></span><span><i className="amber"></i>Reintentos <b>0.3%</b></span></footer></article>
          <article className="panel live-feed"><header><div><small>LIVE FEED</small><h2>Actividad reciente</h2></div><span className="live"><i></i>EN VIVO</span></header><div className="feed-list">{data.events.slice(0,5).map(event=><div key={event.id}><span className={`event-icon ${event.kind}`}>{event.kind==='warning'?<AlertTriangle/>:event.kind==='deploy'?<Sparkles/>:<CheckCircle2/>}</span><p><strong>{event.message}</strong><small>{event.area} · {relativeTime(event.createdAt)}</small></p>{event.value&&<b>{event.value}</b>}</div>)}</div><button className="panel-link" onClick={()=>setToast('Historial operativo actualizado')}>Ver registro completo <ArrowUpRight/></button></article>
        </div>

        <article className="panel assets"><header><div><small>INFRAESTRUCTURA CRÍTICA</small><h2>Salud de servicios</h2></div><button className="density" onClick={()=>setDensity(current=>current==='comfortable'?'compact':'comfortable')}><SlidersHorizontal/> {density==='comfortable'?'Vista compacta':'Vista cómoda'}</button></header><div className="asset-grid">{data.assets.map(asset=><section key={asset.id}><div className="asset-title"><span className={asset.status==='Online'?'ok':'warning'}><ServerCog/></span><div><b>{asset.name}</b><small>{asset.code}</small></div><em className={asset.status.toLowerCase().replace(' ','-')}><i></i>{statusLabel(asset.status)}</em></div><div className="asset-stats"><span><small>FLUJO</small><b>{Math.round(asset.throughput)}<em>/min</em></b></span><span><small>LATENCIA</small><b>{asset.latencyMs}<em>ms</em></b></span><span><small>UPTIME</small><b>{asset.availability}<em>%</em></b></span></div><div className="asset-trace">{[44,61,53,76,64,82,71,90,78,86].map((h,i)=><i key={i} style={{height:`${Math.max(18,h+(asset.id*3))}%`}}></i>)}</div></section>)}</div></article>

        <article className="panel incidents" id="incidents"><header><div><small>GESTIÓN DE RESPUESTA</small><h2>Incidentes activos</h2></div><div className="incident-tools"><label><Search/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Buscar incidente"/></label><button onClick={()=>setIncidentOpen(true)}><Plus/>Registrar</button></div></header><div className="incident-table"><div className="table-head"><span>ID / INCIDENTE</span><span>ÁREA</span><span>SEVERIDAD</span><span>ESTADO</span><span>RESPONSABLE</span></div>{filtered.map(item=><button className="incident-row" key={item.id} onClick={()=>setToast(`${item.code}: detalle cargado`)}><span><b>{item.code}</b><strong>{item.title}</strong></span><span>{item.area}</span><span><em className={`severity ${item.severity.toLowerCase()}`}>{item.severity}</em></span><span><em className="status"><i></i>{statusLabel(item.status)}</em></span><span>{item.assignedTo}<ArrowUpRight/></span></button>)}</div></article>
      </section>
    </main>

    {commandOpen&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setCommandOpen(false)}}><section className="command-palette" role="dialog" aria-modal="true" aria-label="Centro de comandos"><header><Command/><input autoFocus placeholder="Escribe una acción o busca un módulo…"/><kbd>ESC</kbd></header><small>SIMULACIONES EN TIEMPO REAL</small><button onClick={()=>simulate('overload')}><span className="command-icon red"><Activity/></span><p><b>Inyectar pico de carga</b><small>Eleva tráfico y latencia del gateway</small></p><kbd>01</kbd></button><button onClick={()=>simulate('network')}><span className="command-icon amber"><Network/></span><p><b>Simular degradación de red</b><small>Cambia el estado del servicio a riesgo</small></p><kbd>02</kbd></button><button onClick={()=>simulate('recovery')}><span className="command-icon green"><ShieldCheck/></span><p><b>Ejecutar recuperación</b><small>Normaliza el servicio y publica el evento</small></p><kbd>03</kbd></button><footer><span>↑↓ Navegar</span><span>ENTER Ejecutar</span><span>Datos transmitidos con SignalR</span></footer></section></div>}

    {incidentOpen&&<div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setIncidentOpen(false)}}><form className="incident-modal" onSubmit={createIncident}><header><div><small>NUEVO REGISTRO</small><h2>Crear incidente</h2></div><button type="button" onClick={()=>setIncidentOpen(false)} aria-label="Cerrar"><X/></button></header><label>Descripción del incidente<input name="title" required placeholder="Ej. Retrasos en conciliación de pedidos"/></label><div><label>Área<select name="area"><option>Integraciones</option><option>Procesos</option><option>Logística</option><option>Finanzas</option></select></label><label>Severidad<select name="severity"><option>Medium</option><option>High</option><option>Low</option></select></label></div><button className="submit-incident"><Plus/>Crear y notificar al equipo</button></form></div>}
    {toast&&<div className="toast"><CheckCircle2/>{toast}</div>}
  </div>;
}

createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
