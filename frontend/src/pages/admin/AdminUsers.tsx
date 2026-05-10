import { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, Space, Card, Typography, message, Popconfirm, Tag, Switch } from 'antd';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import api from '../../services/api';

const { Title } = Typography;

export default function AdminUsers() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form] = Form.useForm();

  const fetchData = () => {
    setLoading(true);
    api.get('/admin/users').then(res => setData(res.data)).finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, []);

  const handleSubmit = async () => {
    const values = await form.validateFields();
    if (editId) {
      const payload: any = {};
      if (values.display_name) payload.display_name = values.display_name;
      if (values.role) payload.role = values.role;
      if (values.password) payload.password = values.password;
      await api.put(`/admin/users/${editId}`, payload);
      message.success('用户已更新');
    } else {
      await api.post('/auth/users', values);
      message.success('用户已创建');
    }
    setModalOpen(false);
    form.resetFields();
    setEditId(null);
    fetchData();
  };

  const handleEdit = (record: any) => {
    setEditId(record.id);
    form.setFieldsValue({ display_name: record.display_name, role: record.role, password: undefined });
    setModalOpen(true);
  };

  const handleToggleActive = async (id: number, active: boolean) => {
    await api.put(`/admin/users/${id}`, { is_active: active });
    message.success(active ? '已启用' : '已禁用');
    fetchData();
  };

  const handleDelete = async (id: number) => {
    await api.delete(`/admin/users/${id}`);
    message.success('已删除');
    fetchData();
  };

  const roleMap: Record<string, { color: string; text: string }> = {
    admin: { color: 'red', text: '管理员' },
    sales: { color: 'blue', text: '售前经理' },
    director: { color: 'purple', text: '部门总监' },
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', key: 'id', width: 60 },
    { title: '用户名', dataIndex: 'username', key: 'username' },
    { title: '姓名', dataIndex: 'display_name', key: 'display_name' },
    {
      title: '角色', dataIndex: 'role', key: 'role',
      render: (v: string) => { const m = roleMap[v] || { color: 'default', text: v }; return <Tag color={m.color}>{m.text}</Tag>; },
    },
    {
      title: '状态', dataIndex: 'is_active', key: 'is_active', width: 100,
      render: (v: boolean, record: any) => <Switch checked={v} size="small" onChange={(checked) => handleToggleActive(record.id, checked)} />,
    },
    {
      title: '操作', key: 'action', width: 150,
      render: (_: any, record: any) => (
        <Space>
          <a onClick={() => handleEdit(record)}>编辑</a>
          <Popconfirm title="确定删除该用户？" onConfirm={() => handleDelete(record.id)}>
            <a style={{ color: '#ef4444' }}>删除</a>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>用户管理</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditId(null); form.resetFields(); setModalOpen(true); }}>新建用户</Button>
      </div>
      <Card>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 15 }} />
      </Card>

      <Modal title={editId ? '编辑用户' : '新建用户'} open={modalOpen} onOk={handleSubmit} onCancel={() => { setModalOpen(false); setEditId(null); }}>
        <Form form={form} layout="vertical">
          {!editId && (
            <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
              <Input />
            </Form.Item>
          )}
          <Form.Item name="display_name" label="姓名" rules={[{ required: true, message: '请输入姓名' }]}>
            <Input />
          </Form.Item>
          {!editId && (
            <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
              <Input.Password />
            </Form.Item>
          )}
          {editId && (
            <Form.Item name="password" label="重置密码（留空不修改）">
              <Input.Password placeholder="留空不修改" />
            </Form.Item>
          )}
          <Form.Item name="role" label="角色" rules={[{ required: true, message: '请选择角色' }]}>
            <Select options={[
              { value: 'sales', label: '售前经理' },
              { value: 'director', label: '部门总监' },
              { value: 'admin', label: '管理员' },
            ]} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
