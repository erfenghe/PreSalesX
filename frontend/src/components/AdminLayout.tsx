import { Layout, Menu, Avatar, Dropdown, message } from 'antd';
import {
  DashboardOutlined,
  UserOutlined,
  TeamOutlined,
  ProjectOutlined,
  FolderOutlined,
  LogoutOutlined,
  ArrowLeftOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';

const { Sider, Content, Header } = Layout;

const menuItems = [
  { key: '/admin', icon: <DashboardOutlined />, label: '管理总览' },
  { key: '/admin/users', icon: <UserOutlined />, label: '用户管理' },
  { key: '/admin/customers', icon: <TeamOutlined />, label: '客户数据' },
  { key: '/admin/projects', icon: <ProjectOutlined />, label: '项目数据' },
  { key: '/admin/documents', icon: <FolderOutlined />, label: '知识库数据' },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const userName = localStorage.getItem('display_name') || '管理员';

  const selectedKey = location.pathname === '/admin' ? '/admin' : location.pathname;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('display_name');
    localStorage.removeItem('role');
    message.success('已退出登录');
    navigate('/login');
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        theme="dark"
        style={{ background: '#1e1e2d' }}
        width={220}
      >
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <span style={{ color: '#fff', fontSize: collapsed ? 14 : 16, fontWeight: 700 }}>
            {collapsed ? 'ADM' : '后台管理中心'}
          </span>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ background: 'transparent', borderRight: 0 }}
        />
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f0f0f0' }}>
          <a onClick={() => navigate('/dashboard')} style={{ fontSize: 14, color: '#64748b', cursor: 'pointer' }}>
            <ArrowLeftOutlined /> 返回工作台
          </a>
          <Dropdown
            menu={{
              items: [
                { key: 'back', icon: <ArrowLeftOutlined />, label: '返回工作台', onClick: () => navigate('/dashboard') },
                { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: handleLogout },
              ],
            }}
          >
            <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Avatar style={{ background: '#7c3aed' }} icon={<UserOutlined />} />
              <span style={{ fontSize: 13, fontWeight: 500 }}>{userName}</span>
            </div>
          </Dropdown>
        </Header>
        <Content style={{ margin: 24, padding: 24, background: '#f8fafc', minHeight: 'calc(100vh - 64px - 48px)', overflow: 'auto' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
