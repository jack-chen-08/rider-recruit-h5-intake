import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Banner from '../components/Banner'
import SectionCard from '../components/SectionCard'
import { K, lsGet, lsSet } from '../lib/storage'

const RETENTION_DAYS = 90

function plusDays(days: number): string {
  const d = new Date(Date.now() + days * 86400_000)
  return d.toISOString().slice(0, 10)
}

/** 屏 2：告知同意页。未勾选时按钮 disabled，且不发任何网络请求。 */
export default function Consent() {
  const navigate = useNavigate()
  const [checked, setChecked] = useState(false)

  const retentionUntil = useMemo(() => lsGet(K.retentionUntil) || plusDays(RETENTION_DAYS), [])

  useEffect(() => {
    lsSet(K.retentionUntil, retentionUntil)
  }, [retentionUntil])

  const agree = () => {
    if (!checked) return // 双保险：即使被绕过点击也不发请求
    lsSet(K.consentAt, new Date().toISOString())
    navigate('/chat')
  }

  return (
    <div className="page">
      <h1 className="h1">开始前，先跟您说清楚</h1>
      <p className="p">这是一份简版告知。您可以先看完，再决定是否同意。</p>

      <SectionCard title="① 收集什么" testId="consent-collect">
        <ul className="list">
          <li>称呼（可用昵称）</li>
          <li>出生年月（仅到月，用于年龄合规判断）</li>
          <li>意向工作区域（到区/县）</li>
          <li>岗位意向、是否已有电动车、可到岗时间、配送经验</li>
          <li>手机号（仅保存脱敏 token，页面只显示 138****8000 形式）</li>
        </ul>
      </SectionCard>

      <SectionCard title="② 不收集什么" testId="consent-not-collect">
        <ul className="list">
          <li>不收集身份证号、银行卡、人脸、定位轨迹</li>
          <li>不收集通讯录、相册、剪贴板</li>
          <li>不收集与报名无关的健康、婚育、宗教等信息</li>
        </ul>
      </SectionCard>

      <SectionCard title="③ 用途" testId="consent-purpose">
        <ul className="list">
          <li>判断可报名的站点与班次，安排面试时段</li>
          <li>站点联系您确认报名（仅限本次报名）</li>
          <li>不做广告推送，不用于训练对外模型</li>
        </ul>
      </SectionCard>

      <SectionCard title="④ 保存期限" testId="consent-retention">
        <div className="kv">
          <span className="kv__k">retention_until</span>
          <span className="kv__v" data-testid="retention-until">
            {retentionUntil}
          </span>
        </div>
        <p className="muted" style={{ marginTop: '0.375rem' }}>
          自同意之日起 {RETENTION_DAYS} 天（90 天）。到期或您撤回授权时自动删除，删除后不可恢复。
        </p>
      </SectionCard>

      <SectionCard title="⑤ 您的权利" testId="consent-rights">
        <ul className="list">
          <li>查看：随时在「我的信息」看已收集内容（手机号掩码显示）</li>
          <li>更正：发现信息有误可自行修改</li>
          <li>下载副本：导出 JSON 副本留底</li>
          <li>撤回授权：一键删除全部数据并结束服务</li>
          <li>拒绝：不影响您通过线下门店报名</li>
        </ul>
      </SectionCard>

      <Banner tone="warn" testId="consent-tip">
        不勾选不会产生任何请求：勾选前按钮为禁用状态，对话不会开始，也不会上传任何内容。
      </Banner>

      <div className="card">
        <label className="checkbox">
          <input
            id="consent-check"
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            data-testid="consent-check"
          />
          <span>
            我已阅读并同意上述告知，同意收集与使用以上信息（保存 90 天，可随时撤回）。
          </span>
        </label>
      </div>

      <button
        type="button"
        className="btn"
        onClick={agree}
        disabled={!checked}
        aria-disabled={!checked}
        data-testid="consent-start"
      >
        同意并开始
      </button>

      <button
        type="button"
        className="link"
        style={{ alignSelf: 'center' }}
        onClick={() => navigate('/policy-detail')}
        data-testid="consent-decline"
      >
        不同意，先看政策说明
      </button>
      <div className="footer-note">撤回授权入口在「我的信息」页底部</div>
    </div>
  )
}
