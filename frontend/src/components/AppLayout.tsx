import { Layout, Menu, Avatar, Dropdown, message } from 'antd';
import {
  DashboardOutlined,
  TeamOutlined,
  ProjectOutlined,
  FolderOutlined,
  LogoutOutlined,
  UserOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useState } from 'react';

const { Sider, Content, Header } = Layout;

const menuItems = [
  { key: '/dashboard', icon: <DashboardOutlined />, label: '工作台首页' },
  { key: '/customers', icon: <TeamOutlined />, label: '客户管理' },
  { key: '/projects', icon: <ProjectOutlined />, label: '项目管理' },
  { key: '/documents', icon: <FolderOutlined />, label: '知识库管理' },
];

const adminItem = { key: '/admin', icon: <SettingOutlined />, label: '后台管理' };

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const userName = localStorage.getItem('display_name') || '用户';
  const userRole = localStorage.getItem('role') || 'sales';

  const selectedKey = location.pathname.startsWith('/admin') ? '/admin' : location.pathname;

  const visibleMenuItems = userRole === 'admin' ? [...menuItems, adminItem] : menuItems;

  const roleMap: Record<string, string> = {
    admin: '系统管理员',
    sales: '售前解决方案经理',
    director: '售前部门总监',
  };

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
        style={{ background: '#1a3a5c' }}
        width={220}
      >
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <span style={{ color: '#fff', fontSize: collapsed ? 16 : 18, fontWeight: 700 }}>
            {collapsed ? 'PX' : 'PreSalesX'}
          </span>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={visibleMenuItems}
          onClick={({ key }) => navigate(key)}
          style={{ background: 'transparent', borderRight: 0 }}
        />
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f0f0f0' }}>
          <span style={{ fontSize: 16, fontWeight: 600, color: '#1e293b' }}>
            售前智能工作台
          </span>
          <Dropdown
            menu={{
              items: [
                { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: handleLogout },
              ],
            }}
          >
            <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Avatar style={{ background: '#2563eb' }} icon={<UserOutlined />} />
              <div style={{ lineHeight: 1.3 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{userName}</div>
                <div style={{ fontSize: 11, color: '#94a3b8' }}>{roleMap[userRole] || userRole}</div>
              </div>
            </div>
          </Dropdown>
        </Header>
        <Content style={{ margin: 24, padding: 24, background: '#f1f5f9', minHeight: 'calc(100vh - 64px - 48px)', overflow: 'auto' }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
