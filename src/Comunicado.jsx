// ═══════════════════════════════════════════════════════════════════════════
// Comunicado.jsx — Los correos que Bigticket envía desde el Brain (Comunicados).
//
// Cada comunicado llega al correo de la empresa y además deja un aviso en
// Mis mensajes (tipo 'comunicado'). Esta pantalla muestra el correo completo,
// con sus imágenes y adjuntos. Si se abre desde la campana (sin id), muestra
// el más reciente. La base solo entrega los comunicados de la propia empresa.
// ═══════════════════════════════════════════════════════════════════════════
import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'
import { marcarLeida } from './notificaciones'
import { fechaCompleta } from './Mensajes'

export default function Comunicado({ tercero, id, onIr }) {
  const [lista, setLista] = useState(null)      // avisos de comunicados de la empresa
  const [sel, setSel] = useState(id ? String(id) : null)
  const [correo, setCorreo] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!tercero?.tercero_id) return
    supabase.from('notificaciones_tercero')
      .select('id, ref_id, titulo, evento_at, leida_at')
      .eq('tercero_id', tercero.tercero_id).eq('tipo', 'comunicado')
      .order('evento_at', { ascending: false }).limit(50)
      .then(({ data, error }) => {
        if (error) { setError('No pudimos cargar tus correos. Vuelve a intentarlo en un momento.'); setLista([]); return }
        setLista(data || [])
        setSel(s => s || (data && data[0] ? data[0].ref_id : null))
      })
  }, [tercero])

  useEffect(() => {
    if (!sel) return
    setCorreo(null); setError('')
    supabase.rpc('fn_portal_comunicado', { p_id: Number(sel) }).then(({ data, error }) => {
      const c = Array.isArray(data) ? data[0] : data
      if (error || !c) { setError('No pudimos abrir este correo.'); return }
      setCorreo(c)
    })
    // Abrirlo lo deja leído, también cuando se llega desde la campana.
    const n = (lista || []).find(x => x.ref_id === String(sel))
    if (n && !n.leida_at) {
      marcarLeida(n.id)
      setLista(p => (p || []).map(x => x.id === n.id ? { ...x, leida_at: new Date().toISOString() } : x))
    }
  }, [sel, lista === null])

  const adjuntos = Array.isArray(correo?.adjuntos) ? correo.adjuntos.filter(a => a && a.url) : []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <nav className="ms-ruta">
        <a href="#" onClick={e => { e.preventDefault(); onIr && onIr('home') }}>Inicio</a>
        <span>›</span>
        <a href="#" onClick={e => { e.preventDefault(); onIr && onIr('mensajes') }}>Mis mensajes</a>
        <span>›</span>
        <span className="on" aria-current="page">Correo de Bigticket</span>
      </nav>

      <h1 className="bt-titulo">{correo ? correo.asunto : 'Correo de Bigticket'}</h1>
      {error && <div className="dx-error">{error}</div>}

      {lista && lista.length === 0 && !error && (
        <div className="bt-vacio"><h3>Todavía no tienes correos de Bigticket</h3>
          <p>Cuando Bigticket te envíe un comunicado, también podrás leerlo aquí.</p></div>
      )}

      {lista && lista.length > 1 && (
        <select value={sel || ''} onChange={e => setSel(e.target.value)}
          style={{ maxWidth: 520, padding: '8px 10px', borderRadius: 8, border: '1px solid #d0d5dd' }}>
          {lista.map(n => <option key={n.id} value={n.ref_id}>
            {(n.leida_at ? '' : '● ') + String(n.titulo || '').replace(/^Tienes un correo de Bigticket:\s*/, '')} · {fechaCompleta(n.evento_at)}
          </option>)}
        </select>
      )}

      {sel && !correo && !error && <div className="bt-vacio"><h3>Cargando…</h3></div>}

      {correo && (
        <>
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>Enviado el {fechaCompleta(correo.creado_at)} desde comunicados.brain@bigticket.cl</span>
          <iframe title={correo.asunto} sandbox="allow-popups allow-popups-to-escape-sandbox" srcDoc={correo.html}
            style={{ border: '1px solid #e5e7eb', borderRadius: 12, width: '100%', minHeight: 520, background: '#fff' }} />
          {adjuntos.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <strong style={{ color: 'var(--navy)' }}>Adjuntos</strong>
              {adjuntos.map(a => (
                <a key={a.url} href={a.url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost" style={{ alignSelf: 'flex-start' }}>
                  Descargar {a.nombre}
                </a>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
