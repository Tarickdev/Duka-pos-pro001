import { useState } from 'react'
import { Check, Cloud, Database, LockKeyhole, ShieldCheck, Store, UserRound, Wifi, WifiOff } from 'lucide-react'
import { useAppStore } from '@/data/store'
import type { CashierPermissions } from '@/data/model'
import { supabaseConfigured } from '@/data/supabase'
import { formatDate } from '@/lib/format'

interface SettingsProps { onToast: (message: string) => void }
const permissionLabels: Array<{ key: keyof CashierPermissions; title: string; detail: string }> = [
  { key: 'stockEditing', title: 'Kuruhusu kuhariri stoo', detail: 'Cashier anaweza kurekebisha kiasi cha bidhaa na kuhariri kadi za stoo.' },
  { key: 'viewWholesaleCost', title: 'Kuona gharama ya jumla', detail: 'Cashier anaweza kuona bei ya kununua na thamani ya gharama ya stoo.' },
  { key: 'viewProfit', title: 'Kuona faida yote', detail: 'Cashier anaweza kuona faida kwenye dashibodi na ripoti.' },
  { key: 'deleteTransactions', title: 'Kufuta miamala', detail: 'Cashier anaweza kuondoa rekodi ya muamala kwenye kifaa hiki.' },
]

export default function Settings({ onToast }: SettingsProps) {
  const role = useAppStore((state) => state.role)
  const permissions = useAppStore((state) => state.permissions)
  const storeName = useAppStore((state) => state.storeName)
  const ownerName = useAppStore((state) => state.ownerName)
  const ownerPhone = useAppStore((state) => state.ownerPhone)
  const ownerEmail = useAppStore((state) => state.ownerEmail)
  const connectionStatus = useAppStore((state) => state.connectionStatus)
  const connectionMessage = useAppStore((state) => state.connectionMessage)
  const setRole = useAppStore((state) => state.setRole)
  const setPermission = useAppStore((state) => state.setPermission)
  const updateStoreProfile = useAppStore((state) => state.updateStoreProfile)
  const [storeDraft, setStoreDraft] = useState(storeName)
  const [nameDraft, setNameDraft] = useState(ownerName)
  const [phoneDraft, setPhoneDraft] = useState(ownerPhone)
  const [emailDraft, setEmailDraft] = useState(ownerEmail)
  const mayManage = role === 'owner'
  const connectionIcon = connectionStatus === 'connected' ? <Wifi size={15} /> : connectionStatus === 'checking' ? <Cloud size={15} /> : <WifiOff size={15} />
  const connectionName = connectionStatus === 'connected' ? 'Imeunganishwa' : connectionStatus === 'checking' ? 'Inaangalia...' : connectionStatus === 'offline' ? 'Hali ya ndani' : 'Demo ya ndani'
  const saveProfile = (event: React.FormEvent) => {
    event.preventDefault()
    updateStoreProfile(storeDraft.trim() || 'Duka langu', nameDraft.trim() || 'Mmiliki', phoneDraft.trim(), emailDraft.trim())
    onToast('Taarifa za duka zimehifadhiwa.')
  }

  return <>
    <div className="page-head"><div><div className="eyebrow">Mipangilio ya duka</div><h1 className="page-title">Zaidi na mipangilio</h1><p className="page-subtitle">Udhibiti wa ruhusa, taarifa za mmiliki na usawazishaji.</p></div><span className={`status-pill ${connectionStatus === 'connected' ? 'success' : 'warning'}`}>{connectionIcon}{connectionName}</span></div>
    <div className="report-grid">
      <div>
        <section className="panel panel-pad"><div className="panel-head"><div><h2 className="panel-title">Nafasi ya mtumiaji</h2><p className="panel-caption">Badili hali ya demo ili kuona ruhusa za kila nafasi.</p></div><UserRound size={16} className="muted" /></div>
          <div className="form-grid">
            <button className={`secondary-button ${role === 'owner' ? 'green' : ''}`} style={{ height: 58, justifyContent: 'flex-start', padding: '0 14px', borderColor: role === 'owner' ? 'rgba(16,185,129,.3)' : undefined }} onClick={() => setRole('owner')}><span className="avatar owner"><ShieldCheck size={15} /></span><span><strong style={{ display: 'block' }}>Boss / Mmiliki</strong><small className="muted">Ruhusa kamili za duka</small></span>{role === 'owner' && <Check size={14} style={{ marginLeft: 'auto' }} />}</button>
            <button className={`secondary-button ${role === 'cashier' ? 'green' : ''}`} style={{ height: 58, justifyContent: 'flex-start', padding: '0 14px', borderColor: role === 'cashier' ? 'rgba(16,185,129,.3)' : undefined }} onClick={() => setRole('cashier')}><span className="avatar"><UserRound size={15} /></span><span><strong style={{ display: 'block' }}>Cashier</strong><small className="muted">Hufuata ruhusa za Boss</small></span>{role === 'cashier' && <Check size={14} style={{ marginLeft: 'auto' }} />}</button>
          </div>
          {!mayManage && <p className="notice" style={{ marginTop: 14 }}>Uko kwenye hali ya Cashier. Ruhusa zinazoonekana hapa zimewekwa na mmiliki; badili nafasi ili kusimamia mipangilio ya Boss.</p>}
          <div className="subsection"><div className="panel-head"><div><h3 className="panel-title">Ruhusa za Cashier</h3><p className="panel-caption">Boss ndiye anayeamua kila ruhusa.</p></div><LockKeyhole size={14} className="muted" /></div>
            {permissionLabels.map(({ key, title, detail }) => <div className="toggle-row" key={key}>
              <div><div className="toggle-name">{title}</div><div className="toggle-copy">{detail}</div></div>
              <button className={`switch ${permissions[key] ? 'on' : ''}`} disabled={!mayManage} role="switch" aria-checked={permissions[key]} aria-label={title} onClick={() => { setPermission(key, !permissions[key]); onToast(`${title}: ${!permissions[key] ? 'imeruhusiwa' : 'imezuiwa'}.`) }}><span className="switch-knob" /></button>
            </div>)}
          </div>
        </section>

        <section className="panel panel-pad subsection"><div className="panel-head"><div><h2 className="panel-title">Taarifa za duka na mmiliki</h2><p className="panel-caption">Mawasiliano haya hutumika kwenye ripoti na vikumbusho.</p></div><Store size={16} className="muted" /></div>
          <form onSubmit={saveProfile}>
            <div className="form-grid">
              <label className="field-label">Jina la duka<input className="input" value={storeDraft} onChange={(event) => setStoreDraft(event.target.value)} /></label>
              <label className="field-label">Jina la Boss<input className="input" value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} /></label>
              <label className="field-label">Simu ya mmiliki<input className="input" type="tel" value={phoneDraft} onChange={(event) => setPhoneDraft(event.target.value)} placeholder="+255..." /></label>
              <label className="field-label">Email ya mmiliki<input className="input" type="email" value={emailDraft} onChange={(event) => setEmailDraft(event.target.value)} placeholder="boss@duka.co.tz" /></label>
            </div>
            <button className="primary-button" type="submit" style={{ marginTop: 14 }}><Check size={14} /> Hifadhi taarifa</button>
          </form>
        </section>
      </div>
      <aside>
        <section className="panel panel-pad"><div className="panel-head"><div><h2 className="panel-title">Hali ya muunganisho</h2><p className="panel-caption">Data ya ndani inapatikana hata bila mtandao.</p></div>{connectionIcon}</div>
          <div className="notice">{connectionMessage || 'Data imehifadhiwa kwenye kifaa hiki.'}</div>
          <div className="toggle-row"><div><div className="toggle-name">Supabase client</div><div className="toggle-copy">{supabaseConfigured ? 'Project URL na anon key zimewekwa.' : 'Haijasanidiwa — app inatumia demo ya ndani.'}</div></div><span className={`status-pill ${supabaseConfigured ? 'success' : 'warning'}`}>{supabaseConfigured ? 'Tayari' : 'Hiari'}</span></div>
          <div className="toggle-row"><div><div className="toggle-name">Data kwenye kifaa</div><div className="toggle-copy">Local storage · hufanya kazi offline.</div></div><span className="status-pill success">Hai</span></div>
          <div className="toggle-row"><div><div className="toggle-name">Wakati wa leo</div><div className="toggle-copy">{formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div></div><Database size={15} className="muted" /></div>
        </section>
        <section className="panel panel-pad subsection"><div className="panel-head"><div><h2 className="panel-title">Usalama wa uzalishaji</h2><p className="panel-caption">Kabla ya kusawazisha timu nzima.</p></div><LockKeyhole size={15} className="muted" /></div>
          <p className="panel-caption" style={{ lineHeight: 1.75 }}>Supabase Auth na RLS huzuia watumiaji wasioidhinishwa. Hali za Boss/Cashier kwenye demo huhifadhiwa ndani ya kifaa; kwa matumizi ya timu, ongeza uthibitishaji wa Supabase na utekeleze sera za jukumu upande wa seva.</p>
          <p className="panel-caption" style={{ lineHeight: 1.75 }}>Tumia project URL na anon key pekee kwenye app. Usitumie service-role key kwenye browser.</p>
        </section>
      </aside>
    </div>
  </>
}
