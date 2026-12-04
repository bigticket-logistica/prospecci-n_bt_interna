// DesempenoCL.jsx — Portal del transportista (Chile) · Cuidado de Activo → Mi desempeño (pedido I-20).
// Cada tercero ve su nota Geotab diaria y del mes, y sus incumplimientos del mes con fecha. Solo sus patentes
// (la base filtra por la empresa que entró: fn_portal_cl_desempeno). Solo lectura.
// 04-12-2026 · «Resumen del mes» (maqueta de Control y Gestión): una fila por indicador con barra, valor y meta, para
// la empresa consolidada o una patente (fn_portal_cl_indicadores, metas fn_tr_cfg; mismas reglas que el Brain).
import { useEffect, useState } from 'react'
import { supabaseCL } from './supabaseChile'

const FALTAS = { 1: 'No presentación del vehículo', 10: 'Visitas < 90 % de los domicilios', 12: 'Nota Geotab del mes < 90', 13: 'Auditoría no realizada', 14: 'Uso no autorizado del vehículo' }
const RIESGO = { 'Básico': '#1A7A3C', 'Leve': '#002E5D', 'Medio': '#C47A00', 'Alto': '#B42318' }
const pesos = (v) => `$${Math.round(Number(v || 0)).toLocaleString('es-CL')}`
const fecha = (v) => { const d = String(v || '').slice(0, 10).split('-'); return d.length === 3 ? `${d[2]}-${d[1]}` : '' }

export default function DesempenoCL() {
  const [mes, setMes] = useState(new Date().toLocaleDateString('en-CA', { timeZone: 'America/Santiago' }).slice(0, 7))
  const [d, setD] = useState(null)
  const [err, setErr] = useState('')
  const [abierta, setAbierta] = useState(null)
  const [ind, setInd] = useState(null)
  const [meta, setMeta] = useState({})
  const [pat, setPat] = useState('')
  useEffect(() => { supabaseCL.rpc('fn_tr_cfg').then(({ data }) => data && setMeta(data)) }, [])
  useEffect(() => {
    setInd(null)
    supabaseCL.rpc('fn_portal_cl_indicadores', { p_mes: `${mes}-01` }).then(({ data, error }) => setInd(error ? [] : (data || [])))
  }, [mes])
  useEffect(() => {
    setD(null); setErr('')
    supabaseCL.rpc('fn_portal_cl_desempeno', { p_mes: `${mes}-01` }).then(({ data, error }) => {
      if (error) { setErr('No se pudo cargar tu desempeño. Intenta de nuevo en un momento.'); setD({ mes: [], diario: [], faltas: [] }); return }
      setD(data || { mes: [], diario: [], faltas: [] })
    })
  }, [mes])
  const filas = (d?.mes || []).filter((x) => !pat || x.patente === pat)
  const uf = filas.reduce((t, x) => t + Number(x.uf_total || 0), 0)
  const pv = filas.reduce((t, x) => t + Number(x.pesos_visitas || 0), 0)
  return (
    <div>
      <h1 className="pc-h1">Mi desempeño</h1>
      <div className="pc-sub">Tu nota de conducción de Geotab (la del mes es el promedio de los días con actividad; bajo 90 corre multa) y los incumplimientos del mes según el Anexo III. Revísalo seguido para corregir a tiempo.</div>
      <div className="pc-card" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <label style={{ fontSize: 13, color: '#545454' }}>Mes <input type="month" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} /></label>
        {d && <span style={{ fontSize: 13 }}><b>{filas.length}</b> vehículos · multas del mes <b style={{ color: uf || pv ? '#B42318' : '#1A7A3C' }}>{uf} UF{pv ? ` + ${pesos(pv)}` : ''}</b></span>}
      </div>
      {err && <div className="pc-card" style={{ background: '#FBE3E0', color: '#C43D2F' }}>{err}</div>}
      <ResumenMes ind={ind} meta={meta} pat={pat} setPat={setPat} />
      {d === null ? <div className="pc-card">Cargando…</div> : filas.length === 0 ? <div className="pc-card">Sin datos de este mes para tus vehículos.</div> : filas.map((x) => {
        const dias = (d.diario || []).filter((r) => r.patente === x.patente)
        const faltas = (d.faltas || []).filter((f) => f.patente === x.patente)
        return (
          <div key={x.patente} className="pc-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', cursor: 'pointer' }} onClick={() => setAbierta(abierta === x.patente ? null : x.patente)}>
              <b style={{ color: '#002E5D' }}>{x.patente}</b>
              <span style={{ fontWeight: 800, color: x.nota_geotab !== null && Number(x.nota_geotab) < 90 ? '#B42318' : '#1A7A3C' }}>
                {x.nota_geotab !== null ? `Nota ${x.nota_geotab}` : 'Sin nota'}{x.riesgo && <span style={{ color: RIESGO[x.riesgo], marginLeft: 6 }}>· Riesgo {x.riesgo.toLowerCase()}</span>}
                <span style={{ color: '#888', fontWeight: 400, marginLeft: 8 }}>{abierta === x.patente ? '▲' : '▼'}</span>
              </span>
            </div>
            <div style={{ fontSize: 13, color: '#545454', marginTop: 4 }}>
              {faltas.length ? `${faltas.length} incumplimiento(s) este mes` : 'Sin incumplimientos este mes.'}
              {Number(x.uf_total) > 0 && <span style={{ color: '#B42318' }}> · {x.uf_total} UF</span>}
              {Number(x.pesos_visitas) > 0 && <span style={{ color: '#B42318' }}> · {pesos(x.pesos_visitas)}</span>}
            </div>
            {abierta === x.patente && (
              <div style={{ marginTop: 10 }}>
                {faltas.length > 0 && <>
                  <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 4 }}>Incumplimientos</div>
                  {faltas.map((f, i) => (
                    <div key={i} style={{ fontSize: 13, padding: '4px 0', borderTop: '1px solid #eee' }}>
                      <b>{fecha(f.fecha)}</b> · {FALTAS[f.falta] || `Falta ${f.falta}`} · {f.detalle}
                      <span style={{ color: '#B42318', marginLeft: 6 }}>{f.uf !== null ? `${f.uf} UF` : f.monto !== null ? pesos(f.monto) : ''}</span>
                    </div>
                  ))}
                </>}
                <div style={{ fontWeight: 700, fontSize: 13, margin: '10px 0 4px' }}>Nota Geotab por día</div>
                {dias.length === 0 ? <div style={{ fontSize: 13, color: '#888' }}>Sin días con actividad.</div> : (
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ borderCollapse: 'collapse', fontSize: 12.5, minWidth: 460 }}>
                      <thead><tr style={{ color: '#545454', textAlign: 'left' }}>{['Día', 'Nota', 'Km', 'Aceleración', 'Frenado', 'Giro', 'Exceso > 8 %', 'Sin cinturón'].map((h) => <th key={h} style={{ padding: '3px 8px' }}>{h}</th>)}</tr></thead>
                      <tbody>{dias.map((r) => (
                        <tr key={r.fecha} style={{ borderTop: '1px solid #eee' }}>
                          <td style={{ padding: '3px 8px' }}>{fecha(r.fecha)}</td>
                          <td style={{ padding: '3px 8px', fontWeight: 700, color: Number(r.puntaje) < 90 ? '#B42318' : '#1A7A3C' }}>{r.puntaje}</td>
                          <td style={{ padding: '3px 8px' }}>{Math.round(Number(r.km || 0))}</td>
                          <td style={{ padding: '3px 8px' }}>{r.aceleracion}</td><td style={{ padding: '3px 8px' }}>{r.frenado}</td><td style={{ padding: '3px 8px' }}>{r.giro}</td>
                          <td style={{ padding: '3px 8px' }}>{r.exceso}</td><td style={{ padding: '3px 8px' }}>{r.cinturon}</td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

// Resumen del mes: lista de desempeño (una fila por indicador con su medidor, valor y meta), como en la maqueta
function ResumenMes({ ind, meta, pat, setPat }) {
  if (ind === null) return <div className="pc-card">Calculando tus indicadores…</div>
  if (!ind.length) return null
  const n = (v) => Number(v || 0)
  const m = (k, d) => (meta[k] === '' || meta[k] === undefined || meta[k] === null ? d : Number(meta[k]))
  const mNs = m('tr_meta_ns', 100), mGeo = m('tr_meta_geotab', 90), mAud = m('tr_meta_aud', 100), mCert = m('tr_meta_cert', 100), mMer = m('tr_meta_merma', null)
  const pats = [...new Set(ind.map((x) => x.patente))].sort()
  const v = ind.filter((x) => !pat || x.patente === pat)
  const bt = v.filter((x) => x.es_bt)
  const sum = (arr, k) => arr.reduce((t, x) => t + n(x[k]), 0)
  const cargados = sum(v, 'cargados'), ok = sum(v, 'entregados') + sum(v, 'justificadas')
  const geo = bt.filter((x) => x.geotab !== null && x.geotab !== undefined)
  const notaGeo = geo.length ? geo.reduce((t, x) => t + n(x.geotab) * Math.max(1, n(x.geotab_dias)), 0) / geo.reduce((t, x) => t + Math.max(1, n(x.geotab_dias)), 0) : null
  const audP = sum(bt, 'aud_programadas'), audR = sum(bt, 'aud_realizadas')
  // Empresa: mermas, cobros, PNR y certificación son de toda la empresa
  const vendido = sum(ind, 'vendido'), cobros = sum(ind, 'cobros_monto'), cobrosN = sum(ind, 'cobros_n'), pnr = sum(ind, 'pnr_n'), viajes = sum(ind, 'viajes')
  const merma = vendido > 0 ? (100 * cobros) / vendido : null
  const cert = ind.find((x) => x.cert_pct !== null && x.cert_pct !== undefined)?.cert_pct ?? null
  const pctTxt = (x) => (x === null || x === undefined ? '—' : `${Number(x).toFixed(2).replace('.', ',')} %`)
  const pesos = (x) => `$${Math.round(n(x)).toLocaleString('es-CL')}`
  const filas = [
    { t: 'NS de entrega', d: `(entregados + justificadas) ÷ cargados · ${ok.toLocaleString('es-CL')} de ${cargados.toLocaleString('es-CL')} cargados (incluye ${sum(v, 'justificadas')} justificadas)`, val: cargados ? (100 * ok) / cargados : null, meta: mNs, txt: null, metaTxt: `Meta ${mNs} % · Maestro de Operaciones` },
    { t: 'Conducción Geotab', d: 'Nota Safety Scorecard del mes (promedio de los días con actividad) · vehículos propios BT', val: notaGeo, meta: mGeo, txt: notaGeo === null ? (bt.length ? 'Sin datos' : 'No aplica') : notaGeo.toFixed(1).replace('.', ','), metaTxt: `Meta ≥ ${mGeo} · bajo ${mGeo} corre multa` },
    { t: 'Auditorías', d: `Vehículo (días 1 a 5) y limpieza (lunes) · realizadas ${audR}/${audP}`, val: audP ? (100 * audR) / audP : null, meta: mAud, txt: !bt.length ? 'No aplica' : !audP ? 'Sin programar' : null, metaTxt: `Meta ${mAud} %` },
    { t: '% de visitado', d: 'Definición y fuente del dato por confirmar', val: null, meta: null, txt: 'Por confirmar', metaTxt: 'Meta por definir', porConfirmar: true },
    { t: 'Nivel de mermas', d: `Valor de cobros ÷ valor vendido · ${viajes} rutas · vendido ${pesos(vendido)} · cobros ${pesos(cobros)}`, val: merma, meta: mMer, menor: true, empresa: true, sinBarra: true, metaTxt: mMer === null ? 'Meta por definir · Tarifario del Maestro' : `Meta ≤ ${mMer} %` },
    { t: 'Cobros asignados', d: 'Del período · apela desde «Mis cobros»', txt: `${cobrosN} · ${pesos(cobros)}`, empresa: true, sinBarra: true, metaTxt: 'Detalle de estados por confirmar' },
    { t: 'PNRs del período', d: 'Casos de posventa asociados a tu empresa', txt: String(pnr), empresa: true, sinBarra: true, metaTxt: 'Cantidad del período' },
    { t: 'Certificación mensual', d: 'Empresa certificada completa en el mes', val: cert, meta: mCert, empresa: true, metaTxt: `Meta ${mCert} % · Certronic` },
  ]
  const color = (f) => (f.val === null || f.val === undefined || f.meta === null || f.meta === undefined ? '#002E5D' : (f.menor ? f.val <= f.meta : f.val >= f.meta) ? '#1A7A3C' : '#B42318')
  return (
    <div className="pc-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
        <b style={{ color: '#002E5D' }}>Resumen del mes <span style={{ fontWeight: 400, color: '#888', fontSize: 13 }}>· {pat ? `patente ${pat}` : 'consolidado de la empresa'}</span></b>
        <label style={{ fontSize: 13, color: '#545454' }}>Patente <select value={pat} onChange={(e) => setPat(e.target.value)}>
          <option value="">Consolidado empresa</option>{pats.map((p) => <option key={p} value={p}>{p}</option>)}</select></label>
      </div>
      {filas.map((f) => {
        const ancho = f.val === null || f.val === undefined ? 0 : Math.max(0, Math.min(100, f.val))
        return (
          <div key={f.t} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderTop: '1px solid #eee', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 240px', minWidth: 0 }}>
              <div style={{ fontWeight: 700, color: '#002E5D', fontSize: 14 }}>{f.t}
                {f.porConfirmar && <span style={{ marginLeft: 6, background: '#eee', color: '#545454', borderRadius: 4, padding: '1px 5px', fontSize: 10, fontWeight: 800 }}>POR CONFIRMAR</span>}</div>
              <div style={{ fontSize: 12, color: '#777' }}>{f.d}</div>
            </div>
            <div style={{ flex: '1 1 180px', display: 'flex', alignItems: 'center', gap: 8 }}>
              {f.empresa && <span style={{ background: '#eee', color: '#545454', borderRadius: 4, padding: '1px 6px', fontSize: 10, fontWeight: 800 }}>EMPRESA</span>}
              {!f.sinBarra && <div style={{ flex: 1, height: 8, background: '#eee', borderRadius: 4, overflow: 'hidden' }}><div style={{ width: `${ancho}%`, height: 8, background: color(f) === '#B42318' ? '#B42318' : '#002E5D' }} /></div>}
            </div>
            <div style={{ flex: '0 0 170px', textAlign: 'right' }}>
              <div style={{ fontWeight: 800, fontSize: 18, color: color(f) }}>{f.txt ?? pctTxt(f.val)}</div>
              <div style={{ fontSize: 11, color: '#888' }}>{f.metaTxt}</div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
