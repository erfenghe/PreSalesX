import { useEffect, useState } from 'react';
import { Table, Space, Card, Typography, message, Popconfirm, Input, Select, Tag } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import api from '../../services/api';

const { Title } = Typography;

export default function AdminDocuments() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string | undefined>();

  const fetchData = () => {
    setLoading(true);
    api.get('/admin/documents', { params: { search: search || undefined, category: filterCat || undefined } })
      .then(res => setData(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [search, filterCat]);

  const handleDelete = async (id: number) => {
    await api.delete(`/admin/documents/${id}`);
    message.success('已删除');
    fetchData();
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '文件名', dataIndex: 'file_name', key: 'file_name', ellipsis: true },
    { title: '分类', dataIndex: 'category', key: 'category', render: (v: string) => <Tag>{v}</Tag> },
    {
      title: '大小', dataIndex: 'file_size', key: 'file_size',
      render: (v: number) => {
        if (!v) return '-';
        if (v < 1024) return `${v} B`;
        if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`;
        return `${(v / 1024 / 1024).toFixed(1)} MB`;
      },
    },
    { title: '上传人', dataIndex: 'uploaded_by_name', key: 'uploaded_by_name' },
    { title: '上传时间', dataIndex: 'created_at', key: 'created_at', render: (v: string) => v ? new Date(v).toLocaleString('zh-CN') : '-' },
    {
      title: '操作', key: 'action', width: 80,
      render: (_: any, record: any) => (
        <Popconfirm title="确定删除该文档？文件将从服务器永久移除。" onConfirm={() => handleDelete(record.id)}>
          <a style={{ color: '#ef4444' }}>删除</a>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>知识库数据管理</Title>
        <Space>
          <Input placeholder="搜索文档" prefix={<SearchOutlined />} value={search} onChange={e => setSearch(e.target.value)} allowClear style={{ width: 220 }} />
          <Select allowClear placeholder="按分类" style={{ width: 140 }} value={filterCat} onChange={setFilterCat}
            options={['产品白皮书', '技术方案模板', '成功案例集', '行业研究报告', '合同范本', '公司资质文件', '培训材料', '其他'].map(c => ({ value: c, label: c }))} />
        </Space>
      </div>
      <Card>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 15 }} />
      </Card>
    </div>
  );
}
