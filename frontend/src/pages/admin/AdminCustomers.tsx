import { useEffect, useState } from 'react';
import { Table, Space, Card, Typography, message, Popconfirm, Input, Tag } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import api from '../../services/api';

const { Title } = Typography;

export default function AdminCustomers() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const fetchData = () => {
    setLoading(true);
    api.get('/admin/customers', { params: { search: search || undefined } })
      .then(res => setData(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [search]);

  const handleDelete = async (id: number) => {
    await api.delete(`/admin/customers/${id}`);
    message.success('已删除');
    fetchData();
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '客户名称', dataIndex: 'name', key: 'name' },
    { title: '简称', dataIndex: 'short_name', key: 'short_name' },
    { title: '行业', dataIndex: 'industry', key: 'industry' },
    {
      title: '等级', dataIndex: 'level', key: 'level',
      render: (v: string) => {
        const colors: Record<string, string> = { A: 'red', B: 'orange', C: 'default' };
        return <Tag color={colors[v] || 'default'}>{v}</Tag>;
      },
    },
    { title: '关联项目', dataIndex: 'project_count', key: 'project_count', width: 90 },
    { title: '创建时间', dataIndex: 'created_at', key: 'created_at', render: (v: string) => v ? new Date(v).toLocaleString('zh-CN') : '-' },
    {
      title: '操作', key: 'action', width: 80,
      render: (_: any, record: any) => (
        <Popconfirm title="确定删除该客户？关联项目将变为无客户状态。" onConfirm={() => handleDelete(record.id)}>
          <a style={{ color: '#ef4444' }}>删除</a>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>客户数据管理</Title>
        <Input placeholder="搜索客户" prefix={<SearchOutlined />} value={search} onChange={e => setSearch(e.target.value)} allowClear style={{ width: 280 }} />
      </div>
      <Card>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 15 }} />
      </Card>
    </div>
  );
}
