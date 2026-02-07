import React, { useState } from 'react'
import { Form, Input, Select, Upload, Button, Card, message } from 'antd'
import { UploadOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'

const { TextArea } = Input

const CreateRepair = () => {
  const [loading, setLoading] = useState(false)
  const [fileList, setFileList] = useState([])
  const navigate = useNavigate()

  const handleSubmit = async (values) => {
    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('title', values.title)
      formData.append('description', values.description)
      formData.append('category', values.category)
      formData.append('location', values.location)
      formData.append('priority', values.priority || 'normal')

      if (fileList.length > 0) {
        formData.append('image', fileList[0].originFileObj)
      }

      await axios.post('/api/repair', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })

      message.success('报修单提交成功')
      navigate('/repairs')
    } catch (error) {
      message.error(error.response?.data?.error || '提交失败')
    } finally {
      setLoading(false)
    }
  }

  const uploadProps = {
    beforeUpload: (file) => {
      const isImage = file.type.startsWith('image/')
      if (!isImage) {
        message.error('只能上传图片文件')
        return false
      }
      const isLt5M = file.size / 1024 / 1024 < 5
      if (!isLt5M) {
        message.error('图片大小不能超过5MB')
        return false
      }
      return false // 阻止自动上传
    },
    onChange: (info) => {
      setFileList(info.fileList)
    },
    fileList
  }

  return (
    <div>
      <h1 style={{ marginBottom: '24px' }}>提交报修</h1>
      <Card>
        <Form
          layout="vertical"
          onFinish={handleSubmit}
          size="large"
        >
          <Form.Item
            name="title"
            label="标题"
            rules={[{ required: true, message: '请输入标题' }]}
          >
            <Input placeholder="例如：宿舍空调不制冷" />
          </Form.Item>
          <Form.Item
            name="category"
            label="类别"
            rules={[{ required: true, message: '请选择类别' }]}
          >
            <Select placeholder="请选择报修类别">
              <Select.Option value="水电">水电</Select.Option>
              <Select.Option value="网络">网络</Select.Option>
              <Select.Option value="空调">空调</Select.Option>
              <Select.Option value="门窗">门窗</Select.Option>
              <Select.Option value="其他">其他</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="location"
            label="位置"
            rules={[{ required: true, message: '请输入位置' }]}
          >
            <Input placeholder="例如：1号宿舍楼301室" />
          </Form.Item>
          <Form.Item
            name="description"
            label="详细描述"
            rules={[{ required: true, message: '请输入详细描述' }]}
          >
            <TextArea
              rows={4}
              placeholder="请详细描述问题情况..."
            />
          </Form.Item>
          <Form.Item
            name="priority"
            label="优先级"
          >
            <Select defaultValue="normal" placeholder="请选择优先级">
              <Select.Option value="low">低</Select.Option>
              <Select.Option value="normal">普通</Select.Option>
              <Select.Option value="high">高</Select.Option>
              <Select.Option value="urgent">紧急</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item label="上传图片（可选）">
            <Upload {...uploadProps}>
              <Button icon={<UploadOutlined />}>选择图片</Button>
            </Upload>
          </Form.Item>
          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block>
              提交报修
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}

export default CreateRepair
