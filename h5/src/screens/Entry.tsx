import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Banner from '../components/Banner'
import SectionCard from '../components/SectionCard'
import { ensureSession } from '../lib/session'
import { K, lsGet, lsSet, setVisitCookie } from '../lib/storage'

/** 屏 1：入口页。读取 ?source_channel 并落库，用于后续归因。 */
export default function Entry() {
  const navigate = useNavigate()
  const [channel, setChannel] = useState<string>('')
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const ch = (params.get('source_channel') || '').trim() || 'direct'
    setChannel(ch)
    lsSet(K.channel, ch)
    setVisitCookie(ch)
  }, [])

  const start = async () => {
    setStarting(true)
    await ensureSession() // 失败也放行，聊天页会重试
    setStarting(false)
    navigate('/consent')
  }

  return (
    <div className="page">
      <h1 className="h1" data-testid="entry-title">
        骑手报名 · 信息收集
      </h1>
      <p className="p">7 个问题，约 1 分钟。收满即推荐附近站点，可直接约面试时间。</p>

      <SectionCard title="渠道来源">
        <div className="kv">
          <span className="kv__k">source_channel</span>
          <span className="kv__v" data-testid="channel-value">
            {channel || '读取中…'}
          </span>
        </div>
        <div className="kv">
          <span className="kv__k">已记录</span>
          <span className="kv__v">{lsGet(K.channel) ?? '-'}</span>
        </div>
      </SectionCard>

      <Banner tone="info" testId="entry-demo-notice">
        演示环境：全部为合成数据，不涉及任何真实个人信息；手机号仅以掩码形式展示。
      </Banner>

      <SectionCard title="本页会做什么">
        <ul className="list">
          <li>先看「告知同意」，您勾选后才会开始对话</li>
          <li>AI 分 7 步收集报名必需信息，随时可转人工</li>
          <li>看完站点与政策，可直接预约面试时段</li>
        </ul>
      </SectionCard>

      <button type="button" className="btn" onClick={start} disabled={starting} data-testid="entry-start">
        {starting ? '准备中…' : '开始报名'}
      </button>
      <div className="footer-note">ClawHunt 演示 · 任务 2/5 求职者端 H5</div>
    </div>
  )
}
