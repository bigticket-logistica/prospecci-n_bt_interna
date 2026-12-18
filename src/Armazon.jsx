// ═══════════════════════════════════════════════════════════════════════════
// Armazon.jsx — Cabecera, menú lateral e Inicio, replicados de la maqueta de
// marketing (Maqueta7 - Portal Transportista).
//
// Las medidas, colores y tipografías salen tal cual del HTML de la maqueta.
// Cuando algo se aparta de ella es porque la maqueta no lo cubre:
//   · el desplegable de la campana y el de la empresa (la maqueta solo dibuja
//     los botones; aquí hace falta ver los pendientes y poder cerrar sesión)
//   · el menú en teléfono, que la maqueta no diseñó
// ═══════════════════════════════════════════════════════════════════════════
import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from './supabaseClient'
import { cargarNotificaciones, marcarLeida, cuentaCampana } from './notificaciones'
import { sinVer } from './vistos'
import { esMovil } from './ArmazonMovil'

const LOGO = '/logo-bigticket-blanco.png'

// ── Menú ─────────────────────────────────────────────────────────────────
// Lista de la maqueta (menuDefs). `v` es la vista del portal que abre cada
// submenú; las que no tienen pantalla todavía abren EnConstruccion.
const MENU = [
  { key: 'inicio', label: 'Inicio', v: 'home', items: [] },
  { key: 'mensajes', label: 'Mis mensajes', v: 'mensajes', naranja: true, items: [] },
  { key: 'billetera', label: 'Mi billetera', pagos: true, items: [
    { v: 'movimientos', title: 'Movimientos', desc: 'Detalle diario de rutas' },
    { v: 'descuentos', title: 'Descuentos', desc: 'Paquete no devuelto, multas, No Show' },
    { v: 'diferencias', title: 'Mis diferencias', desc: 'Tus reclamos, su estado e historial' },
  ] },
  { key: 'facturacion', label: 'Facturación', pagos: true, items: [
    { v: 'facturacion', title: 'Por facturar', desc: 'Prefacturas, carga de facturas' },
    { v: 'facturado', title: 'Facturado', desc: 'Facturas aprobadas' },
    { v: 'pagado', title: 'Pagado', desc: 'Facturas pagadas y depósitos' },
  ] },
  { key: 'operacion', label: 'Mi operación', items: [
    { v: 'flota', title: 'Mi Flota', desc: 'Vehículos y personal activos' },
    { v: 'desempeno', title: 'Desempeño', desc: 'Indicadores de nivel de servicio' },
    { v: 'reclamos', title: 'Reclamos', desc: 'Lo que todavía está en juego', rojo: true },
  ] },
  { key: 'certificacion', label: 'Certificación', items: [
    { v: 'certificar', title: 'Certificar vehículo y personas', desc: 'Dar de alta conductor, ayudante o vehículo' },
    { v: 'estado', title: 'Estado de certificación', desc: 'Avance de cada trámite y qué documentos faltan' },
    { v: 'firma', title: 'Firma de contrato', desc: 'Firma digitalmente' },
    { v: 'baja', title: 'Solicitar baja', desc: 'Retira un vehículo o persona que ya no opera' },
  ] },
  { key: 'empresa', label: 'Mi empresa', items: [
    { v: 'perfil', title: 'Perfil y cuenta bancaria', desc: 'Tus datos y la cuenta donde recibes los pagos' },
    { v: 'docs', title: 'Documentos', desc: 'Contratos, seguros y anexos' },
  ] },
]

// Qué grupo queda marcado según la pantalla abierta. Las vistas que no están en
// el menú (formularios de certificación, consultas, postula) marcan a su grupo.
const GRUPO_DE = {
  home: 'inicio',
  mensajes: 'mensajes', consultas: 'mensajes', comunicado: 'mensajes',
  movimientos: 'billetera', descuentos: 'billetera',
  facturacion: 'facturacion', facturado: 'facturacion', pagado: 'facturacion',
  flota: 'operacion', desempeno: 'operacion', reclamos: 'operacion',
  certificar: 'certificacion', estado: 'certificacion', firma: 'certificacion', baja: 'certificacion',
  conductor: 'certificacion', ayudante: 'certificacion', vehiculo: 'certificacion',
  perfil: 'empresa', docs: 'empresa',
}


// Íconos del nivel 1 del menú lateral (Maqueta 8.7). Se usan tal cual vienen de
// diseño: línea fina, color heredado del contenedor.
const ICONO_MENU = {
  inicio: '<path d="M3 10a2 2 0 0 1 .7-1.53l7-6a2 2 0 0 1 2.6 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M10 21v-5a2 2 0 0 1 4 0v5"/>',
  mensajes: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/><path d="M7.5 8h9"/><path d="M7.5 12h5"/>',
  billetera: '<path d="M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M21 11.5h-3.5a2 2 0 0 0 0 4H21"/><path d="M6.5 7V5.6a1.5 1.5 0 0 1 1.8-1.47l7.4 1.5A1.5 1.5 0 0 1 16.9 7.1V7"/><path d="M17.5 13.5h.01"/>',
  facturacion: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M12 10v8"/><path d="M14.5 11.5h-3.25a1.75 1.75 0 0 0 0 3.5h1.5a1.75 1.75 0 0 1 0 3.5H9.5"/>',
  operacion: '<path d="M14 17V6a1 1 0 0 0-1-1H6a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1"/><path d="M10 17h5"/><path d="M14 9h3.5l3.5 4.2V16a1 1 0 0 1-1 1h-1"/><path d="M1 9h2.5"/><path d="M1.5 12.5h2"/><circle cx="8" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>',
  certificacion: '<path d="M13 17H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2"/><path d="M6 8h12"/><path d="M6 11.5h5"/><path d="M15.2 15.4 14.5 21l2.5-1.3 2.5 1.3-.7-5.6"/><circle cx="17" cy="13" r="3"/>',
  empresa: '<path d="M3 21V9.5a1 1 0 0 1 .55-.9l8-4a1 1 0 0 1 .9 0l8 4a1 1 0 0 1 .55.9V21"/><path d="M7 21v-7h10v7"/><path d="M7 17.5h10"/><path d="M12 9.5h.01"/>',
}
const IconoMenu = ({ k }) => (
  <span className="nav-icon">
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="0.83"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICONO_MENU[k] || '' }} />
  </span>
)

const Chevron = ({ size = 13, color = 'currentColor', w = 2.5, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={w}
    strokeLinecap="round" strokeLinejoin="round" style={style}><path d="M6 9l6 6 6-6" /></svg>
)

// ── Shell ────────────────────────────────────────────────────────────────
export function Shell({ tercero, email, vista, onNavegar, contadores: fijos = {}, children }) {
  const hoyMx = () => {
    const d = new Date()
    const f = new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: 'short', year: 'numeric',
      timeZone: 'America/Mexico_City' }).format(d).replace(/\./g, '')
    const h = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false,
      timeZone: 'America/Mexico_City' }).format(d)
    return `${f.replace(/ /g, '-')}, ${h} hrs`
  }
  const [abierto, setAbierto] = useState(null)       // grupo desplegado en el menú
  const [panel, setPanel] = useState(null)           // 'campana' | 'empresa' | null
  const [menuMovil, setMenuMovil] = useState(false)
  const [avisos, setAvisos] = useState(null)       // notificaciones del portal
  const [sinLeer, setSinLeer] = useState(0)
  // Contadores del menú. Van acá y no en el inicio porque el menú está siempre
  // a la vista; los que llegan por prop mandan sobre los que calcula el Shell.
  const [enCampana, setEnCampana] = useState(0)
  const [propios, setPropios] = useState({})
  const contadores = { ...propios, ...fijos }          // mensajes de Consultas

  useEffect(() => {
    if (!tercero?.tercero_id) return
    const leer = async () => {
      const [lista, m, c, p] = await Promise.all([
        cargarNotificaciones(tercero.tercero_id),
        // Notificaciones sin leer: es lo que muestra la bandeja y lo que cuenta
        // el número de "Mis mensajes" en el menú.
        supabase.from('notificaciones_tercero').select('id', { count: 'exact', head: true })
          .eq('tercero_id', tercero.tercero_id).is('leida_at', null),
        // Mensajes y solicitudes de Consultas, que son otra cosa.
        supabase.from('vw_campana_tercero').select('total').eq('tercero_id', tercero.tercero_id).maybeSingle(),
        // Los reclamos abiertos alimentan el número del menú: el tercero lo ve
        // esté en la pantalla que esté, no solo al entrar al inicio.
        supabase.from('vw_portal_pnr').select('case_id, sub_estado').eq('resultado', 'en_curso'),
      ])
      // Los reclamos ya vistos no vuelven a contar: el número avisa de lo
      // nuevo. El caso sigue abierto y se ve igual al entrar a la pantalla.
      setAvisos(lista)
      // El menú cuenta solo lo de la bandeja; la campana, todo lo nuevo.
      setSinLeer(m.count || 0)
      setEnCampana((m.count || 0) + (c.data?.total || 0))
      setPropios({ reclamos: sinVer(p.data).length })
    }
    leer()
    // Al leer un mensaje el número baja de inmediato, sin esperar a que el
    // tercero cambie de pantalla ni al refresco del minuto.
    window.addEventListener('bt:leido', leer)
    const t = setInterval(() => { if (!document.hidden) leer() }, 60000)
    return () => {
      window.removeEventListener('bt:leido', leer)
      clearInterval(t)
    }
  }, [tercero])

  // En el teléfono el desplegable queda apretado: la campana lleva directo a
  // la bandeja, como pide la maqueta.
  const abrirCampana = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) { ir('mensajes'); return }
    setPanel(panel === 'campana' ? null : 'campana')
  }

  // "Marcar todo como leído" de la bandeja de la campana (Maqueta 8.9.6).
  const marcarTodoLeido = async () => {
    const { data } = await supabase.from('notificaciones_tercero').select('id')
      .eq('tercero_id', tercero.tercero_id).is('leida_at', null)
    await Promise.all((data || []).map(n => supabase.rpc('fn_portal_marcar_leida', { p_id: n.id })))
    const ahora = new Date().toISOString()
    setAvisos(prev => (prev || []).map(x => x.leida_at ? x : { ...x, leida_at: ahora }))
    window.dispatchEvent(new Event('bt:leido'))
  }

  const abrirAviso = (n) => {
    if (!n.leida_at) {
      marcarLeida(n.id)
      setAvisos(prev => (prev || []).map(x => x.id === n.id ? { ...x, leida_at: new Date().toISOString() } : x))
    }
    ir(n.destino)
  }

  // Igual que la maqueta: navegar cierra cualquier grupo abierto.
  const ir = (v) => {
    setAbierto(null); setPanel(null); setMenuMovil(false)
    onNavegar(v)
    window.scrollTo(0, 0)
  }

  const activo = GRUPO_DE[vista] || 'inicio'
  const grupos = MENU.filter(g => !g.pagos || tercero?.pagosHabilitados)
  // Maqueta 8.9.8: el contador del ícono de mensajes muestra solo los no leídos,
  // el mismo número que el menú lateral y que "N sin leer" de la bandeja.
  const total = sinLeer

  return (
    <div className="bt-shell">
      <header className="bt-header">
        <div className="bt-marca">
          <button className="bt-hamburguesa" aria-label="Abrir menú" onClick={() => setMenuMovil(true)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" /></svg>
          </button>
          <img src={LOGO} alt="Bigticket" className="bt-logo" />
          <span className="bt-sep" />
          <span className="bt-rotulo">Portal Transportista</span>
        </div>

        <div className="bt-acciones">
          <div className="bt-pos">
            <button className={`bt-campana${panel === 'campana' ? ' on' : ''}`} aria-label="Mis mensajes" aria-expanded={panel === 'campana'} onClick={abrirCampana}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              {total > 0 && <span className="bt-campana-n">{total > 99 ? '99+' : total}</span>}
            </button>
            {panel === 'campana' && (
              <Desplegable onCerrar={() => setPanel(null)} ancho={382} clase="bdj">
                <div className="bdj-cab">
                  <span className="bdj-t">
                    <span>Mensajes</span>
                    {sinLeer > 0 && <span className="bdj-pill">{sinLeer} sin leer</span>}
                  </span>
                  {sinLeer > 0 && <button className="bdj-todo" onClick={marcarTodoLeido}>Marcar todo como leído</button>}
                </div>
                <div className="bdj-lista">
                  {avisos === null
                    ? <div className="bt-desp-vacio">Cargando…</div>
                    : [...avisos].sort((x, y) => String(y.evento_at).localeCompare(String(x.evento_at))).slice(0, 5).map(n => (
                      <button key={n.id}
                        className={`bdj-item ${n.leida_at ? 'leido' : 'sin-leer'}${n.destino === 'reclamos' || n.pastilla?.estilo === 'rojo' ? ' e-rojo' : ''}`}
                        onClick={() => abrirAviso(n)}>
                        <span className="bdj-dot" aria-hidden="true" />
                        <span className="bdj-fila">
                          <span className="bdj-tit">{n.titulo}</span>
                          <span className="bdj-hora">{horaBandeja(n.evento_at)}</span>
                        </span>
                      </button>
                    ))}
                  {avisos !== null && avisos.length === 0 && total === 0 && (
                    <div className="bt-desp-vacio">Estás al día. No tienes mensajes nuevos.</div>
                  )}
                </div>
                <a className="bdj-pie" href="#" onClick={e => { e.preventDefault(); ir('mensajes') }}>Ver todos mis mensajes →</a>
              </Desplegable>
            )}
          </div>

          <div className="bt-pos">
            <button className="bt-empresa" title={email}
              onClick={() => setPanel(panel === 'empresa' ? null : 'empresa')}>
              <span>{tercero.nombre}</span>
              <Chevron size={14} color="rgba(255,255,255,.7)" />
            </button>
            {panel === 'empresa' && (
              <Desplegable onCerrar={() => setPanel(null)} ancho={240}>
                <button className="bt-desp-item" onClick={() => ir('perfil')}>
                  <span className="t">Perfil y cuenta bancaria</span>
                  <span className="d">{email}</span>
                </button>
                <button className="bt-desp-item" onClick={() => supabase.auth.signOut()}>
                  <span className="t">Cerrar sesión</span>
                </button>
              </Desplegable>
            )}
          </div>
        </div>
      </header>

      {/* País y hora de México: el tercero y el analista pueden estar en husos
          distintos, así que la hora de referencia va siempre a la vista. */}
      <div className="bt-franja">
        <span>México</span><span>·</span><span>{hoyMx()}</span>
      </div>

      <div className="bt-cuerpo">
        {menuMovil && <div className="bt-velo" onClick={() => setMenuMovil(false)} />}
        <aside className={`bt-lateral${menuMovil ? ' abierto' : ''}`}>
          <nav className="bt-nav">
            {grupos.map(g => {
              // Solo se destaca una sección: la abierta o, si no hay ninguna
              // abierta, la de la página actual.
              const open = abierto === g.key
              const on = activo === g.key && (!abierto || open)
              const conSub = g.items.length > 0
              const nGrupo = g.key === 'mensajes' ? sinLeer
                : g.items.reduce((s, i) => s + (contadores[i.v] || 0), 0)
              return (
                <div key={g.key} className="bt-grupo">
                  <button
                    className={`bt-grupo-btn${on ? ' on' : ''}${open ? ' open' : ''}`}
                    onClick={() => conSub ? setAbierto(open ? null : g.key) : ir(g.v)}>
                    <span className="bt-grupo-izq">
                      <IconoMenu k={g.key} />
                      <span className="bt-grupo-label">{g.label}</span>
                      {nGrupo > 0 && (
                        <span className="bt-contador" style={{ background: g.naranja ? 'var(--orange)' : '#C43D2F' }}>
                          {nGrupo}
                        </span>
                      )}
                    </span>
                    {conSub && <Chevron style={{ flexShrink: 0, marginLeft: 'auto', transition: 'transform .15s ease',
                      transform: `rotate(${open ? '180deg' : '0deg'})` }} />}
                  </button>
                  {open && (
                    <div className="bt-sub">
                      {g.items.map(i => {
                        const n = contadores[i.v] || 0
                        return (
                          <button key={i.v} className={`bt-sub-btn${vista === i.v ? ' on' : ''}`} aria-current={vista === i.v ? 'page' : undefined} onClick={() => ir(i.v)}>
                            <div style={{ minWidth: 0 }}>
                              <div className="bt-sub-t">{i.title}</div>
                              <div className="bt-sub-d">{i.desc}</div>
                            </div>
                            {n > 0 && <span className="bt-sub-n" style={{ background: i.rojo ? '#C43D2F' : 'var(--navy)' }}>{n}</span>}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </nav>
        </aside>

        <main className="bt-main">{children}</main>
      </div>
    </div>
  )
}

// Hora de la bandeja de la campana: "09:12" si es de hoy, "Ayer" o "29/09".
function horaBandeja(v) {
  if (!v) return ''
  const d = new Date(v), hoy = new Date()
  const dia = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const dias = Math.round((dia(hoy) - dia(d)) / 864e5)
  if (dias === 0) return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
  if (dias === 1) return 'Ayer'
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
}

function Desplegable({ onCerrar, ancho, clase, children }) {
  return (
    <>
      <div onClick={onCerrar} style={{ position: 'fixed', inset: 0, zIndex: 40 }} />
      <div className={`bt-desp${clase ? ' ' + clase : ''}`} style={{ width: ancho }}>{children}</div>
    </>
  )
}

// ── Inicio ───────────────────────────────────────────────────────────────
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

const pesos = (n) => n === null || n === undefined ? '—'
  : (Number(n) < 0 ? '−$' : '$') + Math.abs(Number(n)).toLocaleString('es-MX', { maximumFractionDigits: 0 })
const entero = (n) => n === null || n === undefined ? '—' : Number(n).toLocaleString('es-MX', { maximumFractionDigits: 0 })
const pct = (n, dec) => n === null || n === undefined ? '—' : `${Number(n).toFixed(dec)}%`
const fechaDia = (iso) => { const d = new Date(iso + 'T12:00:00'); return `${d.getDate()} de ${MESES[d.getMonth()]}` }
const corta = (iso) => { const d = new Date(iso + 'T12:00:00'); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}` }
const rango = (a, b) => a ? `${corta(a)} – ${corta(b || a)}` : ''
const mesLargo = (p) => { const [y, m] = String(p).split('-'); const t = MESES[Number(m) - 1]; return `${t.charAt(0).toUpperCase()}${t.slice(1)} ${y}` }

// Hito cero del portal: nada anterior se muestra.
const HITO = '2026-09-14'
const isoDe = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// La semana del Brain es la ISO + 1: la 39 va del lunes 14 al domingo 20 de
// septiembre de 2026. El rango sale del número de semana, no de las fechas que
// trae la vista, que son el primer y el último día con movimientos.
function limitesSemana(semana, referencia) {
  const anio = referencia ? Number(String(referencia).slice(0, 4)) : new Date().getFullYear()
  const cuatroEnero = new Date(anio, 0, 4)
  const lunesSemana1 = new Date(anio, 0, 4 - ((cuatroEnero.getDay() + 6) % 7))
  const lunes = new Date(lunesSemana1)
  lunes.setDate(lunes.getDate() + (Number(semana) - 2) * 7)
  const domingo = new Date(lunes)
  domingo.setDate(domingo.getDate() + 6)
  return { desde: isoDe(lunes), hasta: isoDe(domingo) }
}
function limitesMes(periodo) {
  const [y, m] = String(periodo).split('-').map(Number)
  return { desde: isoDe(new Date(y, m - 1, 1)), hasta: isoDe(new Date(y, m, 0)) }
}

// Las vistas de resumen no tienen todavía rutas, devoluciones ni NS a
// domicilio con esos nombres; se toman si existen y si no se muestra "—".
const rutasDe = (r) => r?.rutas ?? r?.jornadas ?? null
const devolucionesDe = (r) => r?.devoluciones ?? null
const nsDomicilioDe = (r) => r?.ns_domicilio ?? null

// Recuadro "fantasma" (maqueta 8.9.23): sin pendientes, sin acción ni enlace.
function TarjetaFantasma({ etiqueta, texto }) {
  return (
    <div className="nt-card nt-card--ghost" aria-label={`${etiqueta}: sin pendientes`}>
      <div className="nt-head">
        <span className="nt-chip--ghost"><span className="nt-dot--ghost" aria-hidden="true" />{etiqueta}</span>
      </div>
      <div className="nt-empty">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#002E5D" strokeWidth="1.8"
          strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.45, flex: 'none' }} aria-hidden="true">
          <circle cx="12" cy="12" r="10" /><path d="m8 12 3 3 5-6" />
        </svg>
        <span className="nt-empty-txt"><span className="t">Todo al día</span><span className="d">{texto}</span></span>
      </div>
    </div>
  )
}

// Fecha de hoy en hora de México (AAAA-MM-DD) y aritmética de días.
const hoyMx = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date())
const menosDias = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10) }
const DIAS_ATRAS = 60
// Botón de flecha del Diario: redondo, con borde, siempre visible.
const flechaDia = (deshabilitado) => ({
  width: 32, height: 32, borderRadius: '50%', border: '1px solid #cbd5e1', background: '#fff',
  color: '#002E5D', fontSize: 18, fontWeight: 700, lineHeight: '28px', textAlign: 'center', padding: 0,
  cursor: deshabilitado ? 'default' : 'pointer', opacity: deshabilitado ? 0.35 : 1,
})
const fechaCortaDia = (iso) => {
  try { return new Date(String(iso).slice(0, 10) + 'T12:00:00Z').toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }) }
  catch { return String(iso).slice(0, 10) }
}

// Leyenda fija: los montos del día se publican solos y pueden ajustarse después.
function LeyendaValores() {
  return (
    <div role="note" style={{ display: 'flex', alignItems: 'flex-start', gap: 8, margin: '4px 0 16px', padding: '9px 12px',
      borderRadius: 8, background: '#eff6ff', border: '1px solid #bfdbfe', color: '#1e3a8a', fontSize: 13, lineHeight: 1.4 }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }}>
        <circle cx="12" cy="12" r="10" /><path d="M12 16v-4M12 8h.01" />
      </svg>
      <span>Los valores de tus tarifas pueden variar en el día.</span>
    </div>
  )
}

export function Inicio({ tercero, perfilOk, onPick }) {
  // Diario: siempre parte en AYER (el día se publica a la mañana siguiente) y
  // permite ir hacia atrás día por día. diaOff = 0 es ayer.
  const [dias, setDias] = useState([])
  const [diaOff, setDiaOff] = useState(0)
  const fechaSel = menosDias(hoyMx(), 1 + diaOff)
  const dia = dias.find(x => String(x.fecha).slice(0, 10) === fechaSel) || { fecha: fechaSel, _vacio: true }
  const [periodos, setPeriodos] = useState([])
  const [vista, setVista] = useState('semana')
  const [idx, setIdx] = useState(0)          // 0 = el período más reciente
  const [avisos, setAvisos] = useState([])
  const [sinLeer, setSinLeer] = useState(0)
  const [riesgo, setRiesgo] = useState(null)   // PNR en curso: casos y monto
  const [descuentos, setDescuentos] = useState(null)  // cobros ya aplicados
  const [fallas, setFallas] = useState([])     // consultas que no respondieron
  // El inicio aparece de una vez. Mostrarlo por partes hacía que la pantalla
  // saltara: primero un aviso suelto y después, de golpe, todo lo demás.
  const [listo, setListo] = useState(false)

  const cargar = useCallback(async () => {
    if (!tercero?.tercero_id) return
    const id = tercero.tercero_id
    // Supabase no lanza excepciones: devuelve { data, error }. Por eso una
    // vista sin permisos o con una columna mal escrita dejaba el inicio vacío
    // sin que nadie se enterara. Acá se recoge cada error y se muestra.
    const fallas = []
    const ok = async (nombre, fn, sino) => {
      try {
        const r = await fn()
        if (r && r.error) { fallas.push(`${nombre}: ${r.error.message || r.error}`); return sino }
        return r
      } catch (e) { fallas.push(`${nombre}: ${e.message || e}`); return sino }
    }
    const [d, p, lista, c, pnr, otros] = await Promise.all([
      ok('resumen del día', () => supabase.from('vw_portal_resumen_dia').select('*').eq('tercero_id', id)
        .lte('fecha', menosDias(hoyMx(), 1)).gte('fecha', menosDias(hoyMx(), DIAS_ATRAS + 1))
        .order('fecha', { ascending: false }), { data: [] }),
      ok('resumen por período', () => supabase.from('vw_portal_resumen_periodo').select('*').eq('tercero_id', id), { data: [] }),
      ok('notificaciones', () => cargarNotificaciones(id), []),
      ok('mensajes', () => supabase.from('vw_campana_tercero').select('mensajes_sin_leer').eq('tercero_id', id).maybeSingle(), { data: null }),
      // Los PNR que todavía se pueden ganar: es plata en riesgo, no un cargo.
      ok('reclamos', () => supabase.from('vw_portal_pnr').select('monto, le_toca_a, resultado'), { data: [] }),
      ok('descuentos', () => supabase.from('vw_portal_mis_descuentos').select('monto'), { data: [] }),
    ])
    setFallas(fallas)
    if (fallas.length) console.error('[portal] inicio:', fallas)
    setDias((d && d.data) || [])
    setPeriodos((p && p.data) || [])
    // En el Inicio van las pendientes y las novedades que todavía no abre.
    // Las jornadas publicadas quedan solo en Mis mensajes: el inicio ya muestra
    // la ganancia del día en su tarjeta, así que repetirla como aviso sobra.
    setAvisos((lista || []).filter(n =>
      n.tipo !== 'jornada_publicada' &&
      n.tipo !== 'nuevo_descuento' && n.tipo !== 'descuento_pnr' &&
      (n.clase === 'pendiente' || !n.leida_at)))
    setSinLeer(c?.data?.mensajes_sin_leer || 0)
    const casos = (pnr && pnr.data) || []
    const enCurso = casos.filter(x => x.resultado === 'en_curso')
    setRiesgo(enCurso.length
      ? { n: enCurso.length,
          monto: enCurso.reduce((t, x) => t + Number(x.monto || 0), 0),
          urgente: enCurso.some(x => x.le_toca_a === 'tercero') }
      : null)
    // Los descuentos ya aplicados van en una sola línea: uno por cobro llenaba
    // el inicio de avisos que el tercero no puede accionar.
    const cobrados = [
      ...casos.filter(x => x.resultado === 'se_cobra'),
      ...((otros && otros.data) || []),
    ]
    setDescuentos(cobrados.length
      ? { n: cobrados.length, monto: cobrados.reduce((t, x) => t + Number(x.monto || 0), 0) }
      : null)
    setListo(true)
  }, [tercero])

  useEffect(() => { cargar() }, [cargar])

  // Sin la cuenta de pago no se le paga: va primero y en rojo.
  // Dos tarjetas en vez de una lista de avisos: lo urgente es la plata en
  // riesgo, y lo importante, lo que puede frenar un pago o bloquear la
  // operación. Una tarjeta sin pendientes no se muestra.
  const urgente = useMemo(() => riesgo && riesgo.urgente
    ? { n: riesgo.n, label: riesgo.n === 1 ? 'Reclamo' : 'Reclamos',
        resumen: `${pesos(riesgo.monto)} Riesgo de cobro` }
    : null, [riesgo])

  const importante = useMemo(() => {
    const cuenta = (destinos) => avisos.filter(n => destinos.includes(n.destino)).length
    const k = [
      { v: 'estado', label: 'Certificación', n: cuenta(['estado', 'certificar', 'firma', 'docs']) },
      { v: 'facturacion', label: 'Facturación', n: cuenta(['facturacion', 'facturado']) },
    ].filter(x => x.n > 0)
    return k.length ? k : null
  }, [avisos])

  const notificaciones = useMemo(() => [
    ...(perfilOk === false ? [{
      id: 'perfil', destino: 'perfil', pastilla: { estilo: 'rojo', etiqueta: 'Urgente' },
      titulo: 'Tu perfil de empresa está incompleto',
      detalle: 'Sin la cuenta de pago (banco, CLABE y su comprobante) no se realizan pagos a tu empresa',
    }] : []),
    // Una sola línea por los reclamos abiertos, con la plata en juego: dos
    // docenas de tarjetas sueltas no le dicen al tercero cuánto arriesga.
    ...(riesgo ? [{
      id: 'reclamos', destino: 'reclamos',
      pastilla: riesgo.urgente ? { estilo: 'rojo', etiqueta: 'Urgente' } : { estilo: 'naranja', etiqueta: 'Importante' },
      titulo: `Tienes ${riesgo.n} ${riesgo.n === 1 ? 'reclamo' : 'reclamos'}`,
      monto: pesos(riesgo.monto),
      cola: 'en riesgo de cobro',
      detalle: riesgo.urgente
        ? 'Hay casos esperando tu respuesta. Responde antes de que venza el plazo.'
        : 'MELI los está revisando. Te avisamos cuando los resuelva.',
    }] : []),
    ...(descuentos ? [{
      id: 'descuentos', destino: 'descuentos', plano: true,
      pastilla: { estilo: 'naranja', etiqueta: 'Informativo' },
      titulo: `${descuentos.n} ${descuentos.n === 1 ? 'descuento aplicado' : 'descuentos aplicados'}`,
      monto: pesos(Math.abs(descuentos.monto)),
      cola: 'en total',
      detalle: 'Revisa el detalle de cada uno en Descuentos.',
    }] : []),
    ...avisos,
    ...(sinLeer > 0 ? [{
      id: 'mensajes', destino: 'mensajes', pastilla: { estilo: 'azul', etiqueta: 'Nuevo' },
      titulo: `${sinLeer} ${sinLeer === 1 ? 'mensaje' : 'mensajes'} de Bigticket sin leer`,
      detalle: 'Léelos y respóndelos en Consultas',
    }] : []),
  ], [perfilOk, avisos, sinLeer, riesgo, descuentos])

  const abrir = (n) => {
    if (typeof n.id === 'number' && !n.leida_at) marcarLeida(n.id)
    onPick(n.destino)
  }

  // Solo desde el hito cero (semana 39), más reciente primero. Las semanas se
  // ordenan por número: el `desde` de la vista es el primer día con algo
  // publicado, no el lunes, y ordenar por él desordenaba la lista.
  const lista = useMemo(() => periodos
    .filter(p => p.tipo === vista)
    .map(p => vista === 'semana'
      ? { ...p, ...limitesSemana(p.periodo, p.desde) }
      : { ...p, ...limitesMes(p.periodo) })
    .filter(p => p.hasta >= HITO)
    .sort((a, b) => b.desde.localeCompare(a.desde)), [periodos, vista])
  useEffect(() => { setIdx(0) }, [vista])
  const actual = lista[idx] || null
  const hayAnterior = idx < lista.length - 1
  const haySiguiente = idx > 0
  const movil = esMovil()

  return (
    <>
      <h1 className="bt-hola">Hola, {tercero.nombre}</h1>

      {fallas.length > 0 && (
        <div className="dx-error" style={{ marginBottom: 20 }}>
          <b>No pudimos cargar parte de tu información.</b> Puedes seguir usando el portal; esto lo
          revisamos nosotros.
          <ul style={{ margin: '8px 0 0', paddingLeft: 20, fontSize: 12.5 }}>
            {fallas.map((f, i) => <li key={i}>{f}</li>)}
          </ul>
        </div>
      )}

      {!listo && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="bt-skel" style={{ height: 70 }} />
          <div className="bt-tarjetas">
            <div className="bt-skel" style={{ height: 196 }} />
            <div className="bt-skel" style={{ height: 196 }} />
          </div>
        </div>
      )}

      {/* Las dos tarjetas van siempre juntas mientras haya algo que mostrar: si
          se ocultara la vacía, la otra se estiraría a lo ancho y la pantalla
          cambiaría de forma según el día. */}
      {listo && movil && (
        <InicioMovil urgente={urgente} importante={importante} onPick={onPick}
          pagos={tercero.pagosHabilitados} dia={dia} setVista={setVista} actual={actual}
          hayAnterior={hayAnterior} haySiguiente={haySiguiente} setIdx={setIdx}
          diaOff={diaOff} setDiaOff={setDiaOff} />
      )}

      {/* Maqueta 8.9.23: URGENTE y ATENCIÓN se muestran siempre. Sin pendientes,
          cada recuadro pasa por separado a modo "fantasma" (no desaparece), para
          que la página no quede corta. */}
      {listo && !movil && (
        <>
          <span className="bt-eyebrow">Notificaciones</span>
          <div className="nt-grid">
            {urgente ? (
              <article className="nt-card">
                <header className="nt-head">
                  <span className="tag tag--urgent"><span className="tag__dot" aria-hidden="true" />URGENTE</span>
                  <span className="nt-resumen">{urgente.resumen}</span>
                </header>
                <button className="nt-kpi" onClick={() => onPick('reclamos')}>
                  <span className="nt-num">{urgente.n}</span>
                  <span className="nt-label">{urgente.label}</span>
                  <span className="nt-cta">Revisar <Chev /></span>
                </button>
              </article>
            ) : <TarjetaFantasma etiqueta="URGENTE" texto="No tienes nada urgente por resolver" />}

            {importante ? (
              <article className="nt-card">
                <header className="nt-head">
                  <span className="tag tag--attention"><span className="tag__dot" aria-hidden="true" />ATENCIÓN</span>
                  <span className="nt-resumen">Riesgo de bloqueo y pago</span>
                </header>
                <div className="nt-kpi-row">
                  {importante.map(k => (
                    <button key={k.v} className="nt-kpi" onClick={() => onPick(k.v)}>
                      <span className="nt-num">{k.n}</span>
                      <span className="nt-label">{k.label}</span>
                      <Chev />
                    </button>
                  ))}
                </div>
              </article>
            ) : <TarjetaFantasma etiqueta="ATENCIÓN" texto="No tienes nada pendiente por revisar" />}
          </div>
        </>
      )}

      {listo && !movil && tercero.pagosHabilitados && (
        <>
        <span className="bt-eyebrow">Movimientos</span>
        <div className="bt-tarjetas">
          <TarjetaMov onIr={() => onPick('movimientos')}>
            <div className="bt-card-cab">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <h3 className="bt-card-t" style={{ margin: 0 }}>Diario</h3>
                  <span className="bt-info">
                    <span className="bt-info-i">i</span>
                    <span className="bt-info-tip">Información actualizada al cierre del día anterior</span>
                  </span>
                </div>
                <p className="bt-card-f">{fechaDia(dia.fecha)}{dia._vacio ? ' · sin movimientos' : ''}</p>
              </div>
              {/* Flechas visibles a los lados y "Hoy" al medio. "Hoy" vuelve al último
                  día publicado (ayer: el día se publica a la mañana siguiente); la
                  fecha exacta va bajo el título. */}
              <div onClick={e => e.stopPropagation()} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button aria-label="Día anterior" title="Ver el día anterior" disabled={diaOff >= DIAS_ATRAS}
                  onClick={() => setDiaOff(o => o + 1)} style={flechaDia(diaOff >= DIAS_ATRAS)}>‹</button>
                <div className="bt-toggle">
                  <button className={`bt-per${diaOff === 0 ? ' on' : ''}`} aria-pressed={diaOff === 0}
                    title="Volver al último día publicado" onClick={() => setDiaOff(0)}>Hoy</button>
                </div>
                <button aria-label="Día siguiente" title={diaOff === 0 ? 'Es el último día publicado' : 'Ver el día siguiente'} disabled={diaOff === 0}
                  onClick={() => setDiaOff(o => Math.max(0, o - 1))} style={flechaDia(diaOff === 0)}>›</button>
              </div>
            </div>
            <Cifras monto={dia?.ganancia} rutas={rutasDe(dia)} datos={[
              [entero(dia?.entregas), 'Entregas'],
              [entero(devolucionesDe(dia)), 'Devoluciones'],
              [pct(dia?.ns, 1), 'Nivel servicio'],
              [pct(nsDomicilioDe(dia), 1), 'NS domicilio'],
            ]} />
          </TarjetaMov>

          <TarjetaMov onIr={() => onPick('movimientos')}>
            <div className="bt-card-cab">
              <div style={{ minWidth: 0 }}>
                <h3 className="bt-card-t">{vista === 'semana' ? 'Semanal' : 'Mensual'}</h3>
                <p className="bt-card-f">
                  {actual ? <span>{rango(actual.desde, actual.hasta)}</span> : 'Todavía no hay datos de este período'}
                </p>
              </div>
              <div className="bt-toggle" onClick={e => e.stopPropagation()}>
                {[['semana', 'Semana'], ['mes', 'Mes']].map(([k, l]) => (
                  <button key={k} className={`bt-per${vista === k ? ' on' : ''}`} onClick={() => setVista(k)}>{l}</button>
                ))}
              </div>
            </div>
            <Cifras monto={actual?.ganancia} rutas={rutasDe(actual)} datos={[
              [entero(actual?.entregas), 'Entregas'],
              [entero(devolucionesDe(actual)), 'Devoluciones'],
              [pct(actual?.ns, 0), 'Nivel servicio'],
              [pct(nsDomicilioDe(actual), 0), 'NS domicilio'],
            ]} />
          </TarjetaMov>
        </div>
        </>
      )}

      {listo && tercero.pagosHabilitados && <LeyendaValores />}

      <div className="bt-cta">
        <div style={{ maxWidth: 520 }}>
          <h3>¿Tienes unidad disponible? Súmate al peak</h3>
          <p>Postula tu vehículo y toma rutas adicionales durante la temporada alta.</p>
        </div>
        <button onClick={() => onPick('postula')}>Postular mi unidad</button>
      </div>
    </>
  )
}

// ── El Inicio en el teléfono ────────────────────────────────────────────────
// Todo en una pantalla: las notificaciones van comprimidas en dos filas que se
// abren al tocarlas, y los movimientos en una sola tarjeta con Día, Semana y
// Mes. Antes eran cuatro tarjetas una debajo de otra y los movimientos
// quedaban fuera de la vista.
function InicioMovil({ urgente, importante, onPick, pagos, dia, setVista, actual, hayAnterior, haySiguiente, setIdx, diaOff = 0, setDiaOff = () => {} }) {
  const [abierta, setAbierta] = useState(null)       // 'urgente' | 'importante'
  const [per, setPer] = useState('dia')
  const elegir = (k) => { setPer(k); if (k !== 'dia') setVista(k) }
  const datos = per === 'dia' ? dia : actual
  const nImp = importante ? importante.reduce((t, k) => t + k.n, 0) : 0
  const alternar = (k) => setAbierta(a => (a === k ? null : k))

  return (
    <>
      {(
        <>
          <span className="bt-eyebrow">Notificaciones</span>
          <div className="im-notis">
            <FilaAviso tipo="urgente" etiqueta="URGENTE" n={urgente ? urgente.n : 0}
              texto={urgente ? urgente.resumen : 'Sin plata en riesgo'}
              abierta={abierta === 'urgente'} onToggle={() => alternar('urgente')}>
              {urgente && (
                <button className="im-accion" onClick={() => onPick('reclamos')}>
                  <b>{urgente.n}</b><span>{urgente.label}</span><em>Revisar <Chev /></em>
                </button>
              )}
            </FilaAviso>
            <FilaAviso tipo="importante" etiqueta="ATENCIÓN" n={nImp}
              texto={importante ? 'Riesgo de bloqueo' : 'Sin pendientes'}
              abierta={abierta === 'importante'} onToggle={() => alternar('importante')}>
              {importante && importante.map(k => (
                <button key={k.v} className="im-accion" onClick={() => onPick(k.v)}>
                  <b>{k.n}</b><span>{k.label}</span><em>Revisar <Chev /></em>
                </button>
              ))}
            </FilaAviso>
          </div>
        </>
      )}

      {pagos && (
        <>
          <span className="bt-eyebrow">Movimientos</span>
          <div className="bt-card im-mov">
            <div className="im-seg" role="tablist">
              {[['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes']].map(([k, l]) => (
                <button key={k} role="tab" aria-selected={per === k} className={per === k ? 'on' : ''}
                  onClick={() => elegir(k)}>{l}</button>
              ))}
            </div>

            <div className="im-per">
              {per === 'dia' ? (
                <>
                  <button className="bt-flecha" aria-label="Día anterior" disabled={diaOff >= DIAS_ATRAS} onClick={() => setDiaOff(o => o + 1)}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"
                      strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                  </button>
                  <span className="im-per-t">
                    <b>{fechaDia(dia.fecha)}</b>{diaOff === 0 ? ' · ayer' : ''}{dia._vacio ? ' · sin movimientos' : ' · al cierre del día'}
                  </span>
                  <button className="bt-flecha" aria-label="Día siguiente" disabled={diaOff === 0} onClick={() => setDiaOff(o => Math.max(0, o - 1))}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"
                      strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                  </button>
                </>
              ) : (
                <>
                  <button className="bt-flecha" aria-label="Anterior" disabled={!hayAnterior} onClick={() => setIdx(i => i + 1)}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"
                      strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6" /></svg>
                  </button>
                  <span className="im-per-t">
                    {actual
                      ? <><b>{per === 'semana' ? `Semana ${actual.periodo}` : mesLargo(actual.periodo)}</b> · {rango(actual.desde, actual.hasta)}</>
                      : 'Sin datos de este período'}
                  </span>
                  <button className="bt-flecha" aria-label="Siguiente" disabled={!haySiguiente} onClick={() => setIdx(i => i - 1)}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"
                      strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                  </button>
                </>
              )}
            </div>

            <Cifras monto={datos?.ganancia} rutas={rutasDe(datos)} datos={[
              [entero(datos?.entregas), 'Entregas'],
              [entero(devolucionesDe(datos)), 'Devoluc.'],
              [pct(datos?.ns, 1), 'Nivel serv.'],
              [pct(nsDomicilioDe(datos), 1), 'Visitado'],
            ]} />

            <button className="im-ver" onClick={() => onPick('movimientos')}>Ver movimientos <Chev /></button>
          </div>
        </>
      )}
    </>
  )
}

// Una fila de aviso: se toca para abrir lo que hay detrás. Sin pendientes no
// se abre y queda en gris, para que la pantalla no cambie de forma según el día.
function FilaAviso({ tipo, etiqueta, n, texto, abierta, onToggle, children }) {
  const vacia = n === 0
  return (
    <div className={`im-fila ${tipo}${vacia ? ' vacia' : ''}${abierta ? ' abierta' : ''}`}>
      <button className="im-fila-cab" onClick={vacia ? undefined : onToggle} aria-expanded={abierta} disabled={vacia}>
        <span className="im-tag">{etiqueta}</span>
        <span className="im-texto">{texto}</span>
        {!vacia && <span className="im-n">{n}</span>}
        {!vacia && <svg className="im-flecha" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>}
      </button>
      {abierta && <div className="im-fila-cuerpo">{children}</div>}
    </div>
  )
}

// Tarjeta de movimientos del escritorio (Maqueta 8.7): toda la tarjeta lleva a
// Movimientos; detrás asoma una hoja al pasar el mouse y aparece "Ver detalle".
function TarjetaMov({ onIr, children }) {
  const tecla = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onIr() } }
  return (
    <div className="kpi-wrap" role="link" tabIndex={0} onClick={onIr} onKeyDown={tecla}>
      <div className="kpi-sheet" aria-hidden="true" />
      <div className="bt-card kpi">
        {children}
        <span className="kpi-cta">Ver detalle <span className="kpi-cta-f">→</span></span>
      </div>
    </div>
  )
}

function Chev() {
  return (
    <svg className="nt-chev" width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m9 18 6-6-6-6" />
    </svg>
  )
}

function Cifras({ monto, rutas, datos }) {
  return (
    <>
      <div className="bt-cifras">
        <div className="bt-monto"><span className="bt-flota">{pesos(monto)}</span></div>
        <div className="bt-rutas">
          <span className="n"><span className="bt-flota">{entero(rutas)}</span></span>
          <span className="l">Rutas</span>
        </div>
      </div>
      <div className="bt-datos">
        {datos.map(([v, l]) => (
          <div key={l}>
            <div className="v"><span className="bt-flota">{v}</span></div>
            <div className="l">{l}</div>
          </div>
        ))}
      </div>
    </>
  )
}

// ── Pantallas que marketing puso en el menú pero todavía no existen ─────────
const PENDIENTES = {
  desempeno: { grupo: 'Mi operación', titulo: 'Desempeño', texto: 'Aquí vas a ver el nivel de servicio, las entregas y las devoluciones de tus rutas, semana a semana.' },
}

export function EnConstruccion({ vista, onBack }) {
  const p = PENDIENTES[vista] || { grupo: '', titulo: 'Próximamente', texto: '' }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <a href="#" className="bt-volver" onClick={e => { e.preventDefault(); onBack() }}>← Volver</a>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span style={{ fontSize: 13, color: 'var(--muted)' }}>{p.grupo}</span>
        <h1 className="bt-titulo">{p.titulo}</h1>
      </div>
      <div className="bt-vacio">
        <h3>Esta sección está en construcción</h3>
        <p>{p.texto}</p>
      </div>
    </div>
  )
}
