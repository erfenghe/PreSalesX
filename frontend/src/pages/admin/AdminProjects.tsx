import { useEffect, useState } from 'react';
import { Table, Space, Card, Typography, message, Popconfirm, Select, Tag } from 'antd';
import api from '../../services/api';

const { Title } = Typography;

export default function AdminProjects() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string | undefined>();

  const fetchData = () => {
    setLoading(true);
    api.get('/admin/projects', { params: { status: filterStatus || undefined } })
      .then(res => setData(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [filterStatus]);

  const handleDelete = async (id: number) => {
    await api.delete(`/admin/projects/${id}`);
    message.success('已删除');
    fetchData();
  };

  const statusMap: Record<string, { color: string; text: string }> = {
    following: { color: 'blue', text: '跟进中' },
    quoted: { color: 'orange', text: '已报价' },
    bidding: { color: 'purple', text: '投标中' },
    won: { color: 'green', text: '已中标' },
    lost: { color: 'red', text: '已丢单' },
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '项目名称', dataIndex: 'name', key: 'name' },
    { title: '客户', dataIndex: 'customer_name', key: 'customer_name' },
    { title: '业务线', dataIndex: 'business_line', key: 'business_line' },
    { title: '预计金额(万)', dataIndex: 'estimated_amount', key: 'estimated_amount', render: (v: number) => v ? `¥${v}` : '-' },
    {
      title: '状态', dataIndex: 'status', key: 'status',
      render: (s: string) => { const m = statusMap[s] || { color: 'default', text: s }; return <Tag color={m.color}>{m.text}</Tag>; },
    },
    { title: '负责人', dataIndex: 'owner_name', key: 'owner_name' },
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at', render: (v: string) => v ? new Date(v).toLocaleString('zh-CN') : '-' },
    {
      title: '操作', key: 'action', width: 80,
      render: (_: any, record: any) => (
        <Popconfirm title="确定删除该项目？" onConfirm={() => handleDelete(record.id)}>
          <a style={{ color: '#ef4444' }}>删除</a>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>项目数据管理</Title>
        <Select allowClear placeholder="按状态筛选" style={{ width: 160 }} value={filterStatus} onChange={setFilterStatus}
          options={Object.entries(statusMap).map(([k, v]) => ({ value: k, label: v.text }))} />
      </div>
      <Card>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 15 }} />
      </Card>
    </div>
  );
}
