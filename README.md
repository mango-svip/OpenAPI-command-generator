# OpenAPI指令生成器 (OpenAPI Command Generator)

这是一个简单而强大的工具，可以导入OpenAPI规范并生成单行的curl或wget命令行请求。

## 功能特点

- 支持从URL、文件或文本导入OpenAPI规范（支持JSON和YAML格式）
- 自动解析API端点、参数和请求体
- 支持自定义基础URL，覆盖OpenAPI规范中的服务器URL
- 自动生成紧凑的单行curl和wget命令
- 支持添加自定义请求头
- 自动处理请求体（压缩JSON到一行）
- 支持复制生成的命令到剪贴板

## 使用方法

1. 启动本地服务器：
   ```bash
   ./start-server.sh
   ```

2. 在浏览器中访问：http://localhost:8000

3. 通过以下三种方式之一导入OpenAPI规范：
   - 输入OpenAPI规范的URL并点击"加载"
   - 上传OpenAPI规范文件（JSON或YAML格式）
   - 粘贴OpenAPI规范内容并点击"解析"

4. 从下拉菜单中选择API端点

5. 填写必要的参数和请求头

6. 如果需要，修改请求体内容

7. 选择命令类型（curl或wget）

8. 点击"生成命令"按钮

9. 复制生成的命令用于API请求

## 示例

项目中包含了一个示例OpenAPI规范文件`example-openapi.json`，可以用来测试工具功能。示例包含了用户管理和认证的API端点，涵盖了GET、POST、PUT和DELETE等常见HTTP方法。

## 技术栈

- 纯前端实现，无需后端服务
- 使用原生JavaScript，无需框架
- 使用js-yaml库解析YAML格式的OpenAPI规范

## 注意事项

- 生成的命令会自动添加Content-Type头（如果用户没有指定）
- 请求体会被压缩到一行，以便于在命令行中使用
- 特殊字符（如单引号）会被正确转义，以防止命令行解析错误