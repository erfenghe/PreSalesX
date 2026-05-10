import { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Typography, Table, Tag } from 'antd';
import { UserOutlined, TeamOutlined, ProjectOutlined, FolderOutlined } from '@ant-design/icons';
import api from '../../services/api';

const { Title } = Typography;

interface AdminStats {
  total_users: number;
  active_users: number;
  total_customers: number;
  total_projects: number;
  total_documents: number;
  total_storage: number;
  projects_by_status: Record<string, number>;
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/stats').then(res => setStats(res.data)).finally(() => setLoading(false));
  }, []);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
    return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
  };

  const statusData = stats?.projects_by_status
    ? Object.entries(stats.projects_by_status).map(([k, v]) => ({
        status: k,
        count: v,
      }))
    : [];

  const statusText: Record<string, { color: string; text: string }> = {
    following: { color: 'blue', text: '跟进中' },
    quoted: { color: 'orange', text: '已报价' },
    bidding: { color: 'purple', text: '投标中' },
    won: { color: 'green', text: '已中标' },
    lost: { color: 'red', text: '已丢单' },
  };

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>后台管理总览</Title>
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic title="用户总数" value={stats?.total_users || 0} prefix={<UserOutlined />} suffix={<span style={{ fontSize: 14, color: '#94a3b8' }}>（活跃 {stats?.active_users || 0}）</span>} />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic title="客户总数" value={stats?.total_customers || 0} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic title="项目总数" value={stats?.total_projects || 0} prefix={<ProjectOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic title="文档总数" value={stats?.total_documents || 0} prefix={<FolderOutlined />} suffix={<span style={{ fontSize: 14, color: '#94a3b8' }}>（{formatSize(stats?.total_storage || 0)}）</span>} />
          </Card>
        </Col>
      </Row>

      <Card title="项目状态分布" size="small">
        <Table
          dataSource={statusData}
          rowKey="status"
          size="small"
          pagination={false}
          loading={loading}
          columns={[
            { title: '状态', dataIndex: 'status', render: (s: string) => { const m = statusText[s] || { color: 'default', text: s }; return <Tag color={m.color}>{m.text}</Tag>; } },
            { title: '项目数', dataIndex: 'count' },
            { title: '占比', render: (_: any, r: any) => stats?.total_projects ? `${((r.count / stats.total_projects) * 100).toFixed(1)}%` : '-' },
          ]}
        />
      </Card>
    </div>
  );
}
