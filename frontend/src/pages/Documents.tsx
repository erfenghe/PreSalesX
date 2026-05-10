import { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, Space, Card, Typography, message, Popconfirm, Upload, Tag } from 'antd';
import { PlusOutlined, UploadOutlined, DownloadOutlined, SearchOutlined } from '@ant-design/icons';
import api from '../services/api';

const { Title } = Typography;

export default function DocumentsPage() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [fileList, setFileList] = useState<any[]>([]);
  const [category, setCategory] = useState('其他');
  const [tags, setTags] = useState('');
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<string | undefined>();
  const [uploading, setUploading] = useState(false);
  const [form] = Form.useForm();

  const fetchData = () => {
    setLoading(true);
    api.get('/documents', { params: { search: search || undefined, category: filterCat || undefined } })
      .then(res => setData(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchData(); }, [search, filterCat]);

  const handleUpload = async () => {
    if (fileList.length === 0) { message.warning('请选择文件'); return; }
    setUploading(true);
    try {
      for (const file of fileList) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('category', category);
        formData.append('tags', tags);
        await api.post('/documents/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      }
      message.success(`${fileList.length} 个文件上传成功`);
      setUploadOpen(false);
      setFileList([]);
      fetchData();
    } catch (err: any) {
      message.error(err.response?.data?.detail || '上传失败');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    await api.delete(`/documents/${id}`);
    message.success('已删除');
    fetchData();
  };

  const handleDownload = (id: number) => {
    window.open(`/api/documents/download/${id}?token=${localStorage.getItem('token')}`, '_blank');
  };

  const columns = [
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
    { title: '标签', dataIndex: 'tags', key: 'tags', render: (v: string) => v ? v.split(',').map((t: string) => <Tag key={t}>{t.trim()}</Tag>) : '-' },
    { title: '上传人', dataIndex: 'uploaded_by_name', key: 'uploaded_by_name', render: (v: string) => v || '-' },
    { title: '上传时间', dataIndex: 'created_at', key: 'created_at', render: (v: string) => v ? new Date(v).toLocaleString('zh-CN') : '-' },
    {
      title: '操作', key: 'action', width: 140,
      render: (_: any, record: any) => (
        <Space>
          <a onClick={() => handleDownload(record.id)}><DownloadOutlined /> 下载</a>
          <Popconfirm title="确定删除该文档？" onConfirm={() => handleDelete(record.id)}>
            <a style={{ color: '#ef4444' }}>删除</a>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>知识库管理</Title>
        <Space>
          <Input placeholder="搜索文档" prefix={<SearchOutlined />} value={search} onChange={e => setSearch(e.target.value)} allowClear style={{ width: 220 }} />
          <Select allowClear placeholder="按分类" style={{ width: 140 }} value={filterCat} onChange={setFilterCat}
            options={['产品白皮书', '技术方案模板', '成功案例集', '行业研究报告', '合同范本', '公司资质文件', '培训材料', '其他'].map(c => ({ value: c, label: c }))} />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setUploadOpen(true)}>上传文档</Button>
        </Space>
      </div>
      <Card>
        <Table dataSource={data} columns={columns} rowKey="id" loading={loading} pagination={{ pageSize: 15 }} />
      </Card>

      <Modal title="上传文档到知识库" open={uploadOpen} onOk={handleUpload} onCancel={() => { setUploadOpen(false); setFileList([]); }} confirmLoading={uploading}>
        <Form layout="vertical">
          <Form.Item label="选择文档（可多选）">
            <Upload beforeUpload={(file) => { setFileList(prev => [...prev, file]); return false; }} onRemove={(file) => { setFileList(prev => prev.filter(f => f !== file)); return true; }} fileList={fileList.map((f, i) => ({ uid: String(i), name: f.name, status: 'done' as const }))} multiple accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.txt,.md">
              <Button icon={<UploadOutlined />}>选择文件</Button>
            </Upload>
            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>支持 PDF、Word、Excel、PPT、图片 · 单文件最大 50MB</div>
          </Form.Item>
          <Form.Item label="文档分类">
            <Select value={category} onChange={setCategory} options={['产品白皮书', '技术方案模板', '成功案例集', '行业研究报告', '合同范本', '公司资质文件', '培训材料', '其他'].map(c => ({ value: c, label: c }))} />
          </Form.Item>
          <Form.Item label="标签（逗号分隔）">
            <Input value={tags} onChange={e => setTags(e.target.value)} placeholder="如：电力交易, 售电" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
