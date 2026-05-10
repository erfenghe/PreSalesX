import { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, Space, Card, Typography, message, Popconfirm, Tag, InputNumber, DatePicker } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import api from '../services/api';
import dayjs from 'dayjs';

const { Title } = Typography;

export default function ProjectsPage() {
  const [data, setData] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [filterStatus, setFilterStatus] = useState<string | undefined>();
  const [form] = Form.useForm();

  const fetchData = () => {
    setLoading(true);
    api.get('/projects', { params: { status: filterStatus || undefined } })
      .then(res => setData(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData();
    api.get('/customers').then(res => setCustomers(res.data));
  }, [filterStatus]);

  const handleSubmit = async () => {
    const values = await form.validateFields();
    if (values.bid_deadline) values.bid_deadline = values.bid_deadline.format('YYYY-MM-DD');
    if (editId) {
      await api.put(`/projects/${editId}`, values);
      message.success('项目已更新');
    } else {
      await api.post('/projects', values);
      message.success('项目已创建');
    }
    setModalOpen(false);
    form.resetFields();
    setEditId(null);
    fetchData();
  };

  const handleEdit = (record: any) => {
    setEditId(record.id);
    form.setFieldsValue({ ...record, bid_deadline: record.bid_deadline ? dayjs(record.bid_deadline) : null });
    setModalOpen(true);
  };

  const handleDelete = async (id: number) => {
    await api.delete(`/projects/${id}`);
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
    { title: '项目名称', dataIndex: 'name', key: 'name' },
    { title: '客户', dataIndex: 'customer_name', key: 'customer_name' },
    { title: '业务线', dataIndex: 'business_line', key: 'business_line' },
    { title: '预计金额(万)', dataIndex: 'estimated_amount', key: 'estimated_amount', render: (v: number) => v ? `¥${v}` : '-' },
    {
      title: '状态', dataIndex: 'status', key: 'status',
      render: (s: string) => { const m = statusMap[s] || { color: 'default', text: s }; return <Tag color={m.color}>{m.text}</Tag>; },
    },
    { title: '投标截止', dataIndex: 'bid_deadline', key: 'bid_deadline' },
    {
      title: '操作', key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <a onClick={() => handleEdit(record)}>编辑</a>
          <Popconfirm title="确定删除？" onConfirm={() => handleDelete(record.id)}>
            <a style={{ color: '#ef4444' }}>删除</a>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>项目管理</Title>
        <Space>
          <Select allowClear placeholder="按状态筛选" style={{ width: 140 }} value={filterStatus} onChange={setFilterStatus}
            options={Object.entries(statusMap).map(([k, v]) => ({ value: k, label: v.text }))} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditId(null); form.resetFields(); setModalOpen(true); }}>新建项目</Button>
        </Space>
      </div>
      <Card>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 15 }} />
      </Card>

      <Modal title={editId ? '编辑项目' : '新建项目'} open={modalOpen} onOk={handleSubmit} onCancel={() => { setModalOpen(false); setEditId(null); }} width={600}>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="项目名称" rules={[{ required: true, message: '请输入项目名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="customer_id" label="关联客户">
            <Select allowClear placeholder="选择客户" options={customers.map((c: any) => ({ value: c.id, label: c.name }))} showSearch optionFilterProp="label" />
          </Form.Item>
          <Space style={{ width: '100%' }} size={16}>
            <Form.Item name="project_type" label="项目类型" style={{ width: 200 }}>
              <Select allowClear placeholder="选择" options={[
                { value: '软件产品采购', label: '软件产品采购' }, { value: '定制开发', label: '定制开发' },
                { value: '运维服务', label: '运维服务' }, { value: '咨询服务', label: '咨询服务' },
              ]} />
            </Form.Item>
            <Form.Item name="business_line" label="业务线" style={{ width: 200 }}>
              <Select allowClear placeholder="选择" options={[
                { value: '智慧金融', label: '智慧金融' }, { value: '智慧能源', label: '智慧能源' },
                { value: '数字企业', label: '数字企业' }, { value: '软件质保', label: '软件质保' },
              ]} />
            </Form.Item>
          </Space>
          <Space style={{ width: '100%' }} size={16}>
            <Form.Item name="estimated_amount" label="预计金额(万元)" style={{ width: 200 }}>
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="bid_deadline" label="投标截止日" style={{ width: 200 }}>
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="status" label="状态" style={{ width: 140 }}>
              <Select options={Object.entries(statusMap).map(([k, v]) => ({ value: k, label: v.text }))} />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </div>
  );
}
