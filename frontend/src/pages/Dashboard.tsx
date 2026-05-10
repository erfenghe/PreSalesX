import { useEffect, useState } from 'react';
import { Row, Col, Card, Statistic, Typography, Table, Tag } from 'antd';
import { TeamOutlined, ProjectOutlined, FolderOutlined, CheckCircleOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const { Title } = Typography;

interface Stats {
  customers: number;
  projects: number;
  documents: number;
  projects_by_status: Record<string, number>;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [recentProjects, setRecentProjects] = useState<any[]>([]);
  const [recentDocs, setRecentDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.get('/dashboard/stats'),
      api.get('/dashboard/recent-projects'),
      api.get('/dashboard/recent-documents'),
    ]).then(([s, p, d]) => {
      setStats(s.data);
      setRecentProjects(p.data);
      setRecentDocs(d.data);
    }).finally(() => setLoading(false));
  }, []);

  const statusMap: Record<string, { color: string; text: string }> = {
    following: { color: 'blue', text: '跟进中' },
    quoted: { color: 'orange', text: '已报价' },
    bidding: { color: 'purple', text: '投标中' },
    won: { color: 'green', text: '已中标' },
    lost: { color: 'red', text: '已丢单' },
  };

  const projectColumns = [
    { title: '项目名称', dataIndex: 'name', key: 'name' },
    { title: '客户', dataIndex: 'customer_name', key: 'customer_name' },
    { title: '预计金额(万)', dataIndex: 'estimated_amount', key: 'estimated_amount', render: (v: number) => v ? `¥${v}` : '-' },
    {
      title: '状态', dataIndex: 'status', key: 'status',
      render: (s: string) => { const m = statusMap[s] || { color: 'default', text: s }; return <Tag color={m.color}>{m.text}</Tag>; },
    },
    { title: '投标截止', dataIndex: 'bid_deadline', key: 'bid_deadline' },
  ];

  const docColumns = [
    { title: '文件名', dataIndex: 'file_name', key: 'file_name' },
    { title: '分类', dataIndex: 'category', key: 'category' },
    { title: '大小', dataIndex: 'file_size', key: 'file_size', render: (v: number) => v ? `${(v / 1024).toFixed(1)} KB` : '-' },
  ];

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>工作台首页</Title>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card hoverable onClick={() => navigate('/customers')} loading={loading}>
            <Statistic title="客户总数" value={stats?.customers || 0} prefix={<TeamOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card hoverable onClick={() => navigate('/projects')} loading={loading}>
            <Statistic title="项目总数" value={stats?.projects || 0} prefix={<ProjectOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card hoverable onClick={() => navigate('/documents')} loading={loading}>
            <Statistic title="知识库文档" value={stats?.documents || 0} prefix={<FolderOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card loading={loading}>
            <Statistic title="已中标项目" value={stats?.projects_by_status?.won || 0} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#10b981' }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={14}>
          <Card title="最近项目" size="small">
            <Table dataSource={recentProjects} columns={projectColumns} rowKey="id" size="small" pagination={false} loading={loading} />
          </Card>
        </Col>
        <Col span={10}>
          <Card title="最近上传文档" size="small">
            <Table dataSource={recentDocs} columns={docColumns} rowKey="id" size="small" pagination={false} loading={loading} />
          </Card>
        </Col>
      </Row>
    </div>
  );
}
