import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function LoginPage() {
  const navigate = useNavigate();
  const [form] = Form.useForm();

  const handleLogin = async (values: { username: string; password: string }) => {
    try {
      const formData = new URLSearchParams();
      formData.append('username', values.username);
      formData.append('password', values.password);
      const res = await api.post('/auth/login', formData);
      localStorage.setItem('token', res.data.access_token);
      localStorage.setItem('display_name', res.data.user.display_name);
      localStorage.setItem('role', res.data.user.role);
      message.success(`欢迎回来，${res.data.user.display_name}`);
      navigate('/dashboard');
    } catch (err: any) {
      message.error(err.response?.data?.detail || '登录失败');
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #1a3a5c 0%, #0f2744 100%)' }}>
      <Card style={{ width: 400, borderRadius: 12, boxShadow: '0 25px 60px rgba(0,0,0,0.3)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h1 style={{ fontSize: 24, color: '#1a3a5c', fontWeight: 700, margin: 0 }}>PreSalesX</h1>
          <p style={{ fontSize: 13, color: '#94a3b8', marginTop: 4 }}>浙江网新恒天软件有限公司 · 售前智能工作台</p>
        </div>
        <Form form={form} onFinish={handleLogin} initialValues={{ username: 'zhangmingyuan', password: '123456' }}>
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input prefix={<UserOutlined />} placeholder="用户名" size="large" />
          </Form.Item>
          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="密码" size="large" />
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" block size="large">登 录</Button>
          </Form.Item>
        </Form>
        <div style={{ textAlign: 'center', fontSize: 12, color: '#94a3b8' }}>
          默认账号：zhangmingyuan / 123456 &nbsp;|&nbsp; admin / admin123
        </div>
      </Card>
    </div>
  );
}
