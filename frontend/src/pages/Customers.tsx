import { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, Space, Card, Typography, message, Popconfirm, Tag } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import api from '../services/api';

const { Title } = Typography;

export default function CustomersPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [form] = Form.useForm();

  const fetchData = () => {
    setLoading(true);
    api.get('/customers', { params: { search: search || undefined } })
      .then(res => setData(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [search]);

  const handleSubmit = async () => {
    const values = await form.validateFields();
    if (editId) {
      await api.put(`/customers/${editId}`, values);
      message.success('客户已更新');
    } else {
      await api.post('/customers', values);
      message.success('客户已创建');
    }
    setModalOpen(false);
    form.resetFields();
    setEditId(null);
    fetchData();
  };

  const handleEdit = (record: any) => {
    setEditId(record.id);
    form.setFieldsValue(record);
    setModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    await api.delete(`/customers/${id}`);
    message.success('已删除');
    fetchData();
  };

  const columns = [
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
    { title: '地址', dataIndex: 'address', key: 'address', ellipsis: true },
    {
      title: '操作', key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <a onClick={() => handleEdit(record)}>编辑</a>
          <Popconfirm title="确定删除该客户？" onConfirm={() => handleDelete(record.id)}>
            <a style={{ color: '#ef4444' }}>删除</a>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>客户管理</Title>
        <Space>
          <Input placeholder="搜索客户" prefix={<SearchOutlined />} value={search} onChange={e => setSearch(e.target.value)} allowClear style={{ width: 240 }} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditId(null); form.resetFields(); setModalOpen(true); }}>新建客户</Button>
        </Space>
      </div>
      <Card>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 15 }} />
      </Card>

      <Modal title={editId ? '编辑客户' : '新建客户'} open={modalOpen} onOk={handleSubmit} onCancel={() => { setModalOpen(false); setEditId(null); }}>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="客户名称" rules={[{ required: true, message: '请输入客户名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="short_name" label="简称"><Input /></Form.Item>
          <Form.Item name="industry" label="所属行业">
            <Select allowClear placeholder="选择行业" options={[
              { value: '金融', label: '金融' }, { value: '电力', label: '电力' }, { value: '能源', label: '能源' },
              { value: '政务', label: '政务' }, { value: '制造', label: '制造' }, { value: '其他', label: '其他' },
            ]} />
          </Form.Item>
          <Form.Item name="level" label="客户等级">
            <Select options={[{ value: 'A', label: 'A - 战略' }, { value: 'B', label: 'B - 重点' }, { value: 'C', label: 'C - 普通' }]} />
          </Form.Item>
          <Form.Item name="address" label="地址"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
