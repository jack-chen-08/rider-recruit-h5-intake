import { useNavigate } from 'react-router-dom'
import SectionCard from '../components/SectionCard'

/** 政策说明页：从「不同意」出口进入，不需要任何网络请求 */
export default function PolicyDetail() {
  const navigate = useNavigate()
  return (
    <div className="page">
      <h1 className="h1">政策说明（完整版）</h1>
      <p className="p">在您同意之前，这里把规则说完整。不同意也可以看完再走。</p>

      <SectionCard title="1. 处理者与目的" testId="pd-1">
        <ul className="list">
          <li>处理者：示例招募平台（演示主体，非真实企业）</li>
          <li>目的：判断可报名站点、安排面试时段、站点联系确认</li>
        </ul>
      </SectionCard>

      <SectionCard title="2. 处理的信息范围" testId="pd-2">
        <ul className="list">
          <li>称呼、出生年月（到月）、意向区域、岗位意向</li>
          <li>是否已有电动车、可到岗时间、配送经验</li>
          <li>手机号：仅保存脱敏 token，展示为 138****8000</li>
        </ul>
      </SectionCard>

      <SectionCard title="3. 不收集的信息" testId="pd-3">
        <ul className="list">
          <li>身份证号、银行卡、人脸、定位轨迹</li>
          <li>通讯录、相册、剪贴板、设备内其他应用数据</li>
        </ul>
      </SectionCard>

      <SectionCard title="4. 保存期限" testId="pd-4">
        <ul className="list">
          <li>自同意之日起 90 天（retention_until）</li>
          <li>到期自动删除；撤回授权时立即删除</li>
          <li>删除范围：localStorage / sessionStorage / cookie / IndexedDB 及服务端会话槽位</li>
        </ul>
      </SectionCard>

      <SectionCard title="5. 您的权利与行使方式" testId="pd-5">
        <ul className="list">
          <li>查看：我的信息 → 查看已收集信息</li>
          <li>更正：我的信息 → 更正信息</li>
          <li>可携带：我的信息 → 下载我的数据副本（JSON）</li>
          <li>撤回：我的信息 → 撤回授权并删除全部数据</li>
        </ul>
      </SectionCard>

      <SectionCard title="6. AI 使用说明" testId="pd-6">
        <ul className="list">
          <li>对话与问答由 AI 生成，页面顶部常驻标识</li>
          <li>AI 回答标注出处，仅供参考，不构成用工承诺</li>
          <li>可随时点顶部「转人工」</li>
        </ul>
      </SectionCard>

      <button type="button" className="btn btn--quiet" onClick={() => navigate('/consent')} data-testid="pd-back">
        返回告知同意页
      </button>
      <button type="button" className="btn" onClick={() => navigate('/')}>
        先去首页看看
      </button>
    </div>
  )
}
