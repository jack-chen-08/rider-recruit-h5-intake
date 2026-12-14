import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Banner from '../components/Banner'
import Modal from '../components/Modal'
import PhoneBind from '../components/PhoneBind'
import SectionCard from '../components/SectionCard'
import { deleteOutboxDb } from '../lib/db'
import { FIELD_LABELS, FIELD_ORDER } from '../lib/types'
import type { FieldKey } from '../lib/types'
import {
  K,
  lsGet,
  lsGetJSON,
  lsSetJSON,
  purgeAllStorage,
  ssGet,
  ssGetJSON,
} from '../lib/storage'

interface StoredProfile {
  values: Partial<Record<FieldKey, string>>
  progress?: { done: number; total: number; fields: string[] }
  updated_at?: number
}

/** 屏 7：我的信息（查看 / 更正 / 下载副本 / 撤回授权） */
export default function Me() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<StoredProfile>(() =>
    lsGetJSON<StoredProfile>(K.profile, { values: {} }),
  )
  const [phoneMask, setPhoneMask] = useState<string | null>(lsGet(K.phoneMask))
  const [openDetail, setOpenDetail] = useState(false)
  const [editing, setEditing] = useState(false)
  const [nameDraft, setNameDraft] = useState(profile.values.name ?? '')
  const [tip, setTip] = useState('')
  const [confirmOpen, setConfirmOpen] = useState(false)

  const saveName = () => {
    const next: StoredProfile = {
      ...profile,
      values: { ...profile.values, name: nameDraft.trim() },
      updated_at: Date.now(),
    }
    lsSetJSON(K.profile, next)
    setProfile(next)
    setEditing(false)
    setTip('已更正并保存（本机 + 服务端下次对话生效）')
  }

  const downloadCopy = () => {
    const payload = {
      exported_at: new Date().toISOString(),
      disclaimer: '演示数据，全部为合成内容，不含任何真实个人信息',
      session_id: ssGet(K.sessionId),
      source_channel: lsGet(K.channel),
      consent: {
        granted_at: lsGet(K.consentAt),
        retention_until: lsGet(K.retentionUntil),
        retention_days: 90,
      },
      profile: profile.values,
      phone: {
        mask: phoneMask ?? '未绑定',
        token: (lsGet(K.phoneToken) ?? '').slice(0, 11) + '…',
        note: '仅保存脱敏 token，明文不落库',
      },
      booking: ssGetJSON(K.booking, null),
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `my-info-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    setTip('已生成 JSON 副本并开始下载')
  }

  const withdraw = async () => {
    try {
      await purgeAllStorage(deleteOutboxDb)
      setConfirmOpen(false)
      navigate('/end', { replace: true })
    } catch (err) {
      setConfirmOpen(false)
      setTip(`撤回失败：${(err as Error).message}，请重试`)
    }
  }

  const collected = FIELD_ORDER.filter((f) => profile.values[f])

  return (
    <div className="page">
      <h1 className="h1">我的信息</h1>
      <p className="p">这里能看到我们保存了什么，也能改、能导出、能删。</p>

      {tip ? (
        <Banner tone="ok" testId="me-tip">
          {tip}
        </Banner>
      ) : null}

      <SectionCard title="基本信息" testId="me-basic">
        <div className="kv">
          <span className="kv__k">手机号</span>
          <span className="kv__v" data-testid="masked-phone">
            {phoneMask ?? '未绑定'}
          </span>
        </div>
        <div className="kv">
          <span className="kv__k">称呼</span>
          <span className="kv__v" data-testid="me-name">
            {profile.values.name || '未填写'}
          </span>
        </div>
        <div className="kv">
          <span className="kv__k">已收集</span>
          <span className="kv__v" data-testid="me-progress">
            {profile.progress ? `${profile.progress.done}/${profile.progress.total}` : `${collected.length}/7`}
          </span>
        </div>
        <div className="kv">
          <span className="kv__k">保存至</span>
          <span className="kv__v">{lsGet(K.retentionUntil) ?? '-'}（90 天）</span>
        </div>
      </SectionCard>

      {openDetail ? (
        <SectionCard title="查看：已收集明细" testId="me-detail">
          {collected.length === 0 ? (
            <p className="muted">本机暂无已收集字段（可能未完成对话）。</p>
          ) : (
            collected.map((f) => (
              <div className="kv" key={f}>
                <span className="kv__k">{FIELD_LABELS[f]}</span>
                <span className="kv__v">{profile.values[f]}</span>
              </div>
            ))
          )}
          <div className="kv">
            <span className="kv__k">手机号（掩码）</span>
            <span className="kv__v">{phoneMask ?? '未绑定'}</span>
          </div>
          <p className="disclaimer" style={{ marginTop: '0.5rem' }}>
            明文手机号不在本机、也不在服务端保存；页面与导出均只出现掩码。
          </p>
        </SectionCard>
      ) : null}

      {editing ? (
        <SectionCard title="更正信息" testId="me-edit-form">
          <div className="stack">
            <label className="muted" htmlFor="me-name-input">
              称呼
            </label>
            <input
              id="me-name-input"
              className="input"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              data-testid="me-name-input"
            />
            <button type="button" className="btn" onClick={saveName} data-testid="me-name-save">
              保存更正
            </button>
            <div className="muted">更正手机号（重新走 vault 脱敏，旧 token 作废）</div>
            <PhoneBind currentMask={phoneMask} onBound={(m) => setPhoneMask(m)} />
          </div>
        </SectionCard>
      ) : null}

      {!phoneMask ? (
        <SectionCard title="绑定手机号（可选）" testId="me-phone">
          <PhoneBind currentMask={phoneMask} onBound={(m) => setPhoneMask(m)} />
        </SectionCard>
      ) : null}

      <div className="stack">
        <button type="button" className="btn btn--quiet" onClick={() => setOpenDetail((v) => !v)} data-testid="me-view">
          {openDetail ? '收起明细' : '查看已收集信息'}
        </button>
        <button type="button" className="btn btn--quiet" onClick={() => setEditing((v) => !v)} data-testid="me-edit">
          {editing ? '收起更正表单' : '更正信息'}
        </button>
        <button type="button" className="btn btn--quiet" onClick={downloadCopy} data-testid="me-download">
          下载我的数据副本（JSON）
        </button>
        <button type="button" className="btn btn--danger" onClick={() => setConfirmOpen(true)} data-testid="me-withdraw">
          撤回授权并删除全部数据
        </button>
      </div>

      <Modal
        open={confirmOpen}
        title="确认撤回授权？"
        confirmText="确认撤回"
        cancelText="再想想"
        onCancel={() => setConfirmOpen(false)}
        onConfirm={withdraw}
        testId="withdraw-modal"
      >
        <p className="p">
          将立即删除 localStorage、sessionStorage、cookie 与 IndexedDB 中的全部数据，并结束本次服务。删除后不可恢复。
        </p>
      </Modal>

      <div className="footer-note">演示数据 · 无真实个人信息</div>
    </div>
  )
}
