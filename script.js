document.addEventListener('DOMContentLoaded', function() {
    // 全局变量存储解析后的OpenAPI规范
    let openApiSpec = null;
    let selectedEndpoint = null;
    let selectedMethod = null;
    let customBaseUrl = ''; // 存储用户自定义的基础URL

    // 获取DOM元素
    const loadUrlBtn = document.getElementById('load-url');
    const openApiFileInput = document.getElementById('openapi-file');
    const parseTextBtn = document.getElementById('parse-text');
    const endpointSelect = document.getElementById('endpoint-select');
    const baseUrlInput = document.getElementById('base-url');
    const apiSelectionSection = document.getElementById('api-selection');
    const endpointDetailsSection = document.getElementById('endpoint-details');
    const endpointTitle = document.getElementById('endpoint-title');
    const endpointDescription = document.getElementById('endpoint-description');
    const paramsContainer = document.getElementById('params-container');
    const headersContainer = document.getElementById('headers-container');
    const addHeaderBtn = document.getElementById('add-header');
    const requestBodyTextarea = document.getElementById('request-body');
    const generateCommandBtn = document.getElementById('generate-command');
    const commandOutput = document.getElementById('command-output');
    const copyCommandBtn = document.getElementById('copy-command');

    // 基础URL输入事件
    baseUrlInput.addEventListener('input', function() {
        customBaseUrl = this.value.trim();
    });

    // 从URL加载OpenAPI规范
    loadUrlBtn.addEventListener('click', async function() {
        const url = document.getElementById('openapi-url').value.trim();
        if (!url) {
            alert('请输入有效的URL');
            return;
        }

        try {
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`HTTP错误: ${response.status}`);
            }
            
            const contentType = response.headers.get('content-type');
            let data;
            
            if (contentType && contentType.includes('application/json')) {
                data = await response.json();
            } else {
                // 假设是YAML
                const text = await response.text();
                data = jsyaml.load(text);
            }
            
            processOpenApiSpec(data);
        } catch (error) {
            alert(`加载失败: ${error.message}`);
        }
    });

    // 从文件加载OpenAPI规范
    openApiFileInput.addEventListener('change', function(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                let data;
                if (file.name.endsWith('.json')) {
                    data = JSON.parse(e.target.result);
                } else if (file.name.endsWith('.yaml') || file.name.endsWith('.yml')) {
                    data = jsyaml.load(e.target.result);
                } else {
                    throw new Error('不支持的文件格式，请使用JSON或YAML文件');
                }
                processOpenApiSpec(data);
            } catch (error) {
                alert(`解析失败: ${error.message}`);
            }
        };
        reader.readAsText(file);
    });

    // 从文本解析OpenAPI规范
    parseTextBtn.addEventListener('click', function() {
        const text = document.getElementById('openapi-text').value.trim();
        if (!text) {
            alert('请输入OpenAPI规范内容');
            return;
        }

        try {
            let data;
            // 尝试解析为JSON
            try {
                data = JSON.parse(text);
            } catch (jsonError) {
                // 如果JSON解析失败，尝试解析为YAML
                try {
                    data = jsyaml.load(text);
                } catch (yamlError) {
                    throw new Error('无法解析内容，请确保是有效的JSON或YAML格式');
                }
            }
            processOpenApiSpec(data);
        } catch (error) {
            alert(`解析失败: ${error.message}`);
        }
    });

    // 处理OpenAPI规范
    function processOpenApiSpec(spec) {
        // 验证是否为有效的OpenAPI规范
        if (!spec || (!spec.swagger && !spec.openapi)) {
            alert('无效的OpenAPI规范');
            return;
        }

        openApiSpec = spec;
        populateEndpointSelect();
        apiSelectionSection.classList.remove('hidden');
        
        // 如果规范中有服务器信息，显示在基础URL输入框中作为默认值
        if (spec.servers && spec.servers.length > 0) {
            baseUrlInput.value = spec.servers[0].url;
            customBaseUrl = spec.servers[0].url;
        } else {
            baseUrlInput.value = '';
            customBaseUrl = '';
        }
    }

    // 填充端点选择下拉框
    function populateEndpointSelect() {
        // 清空现有选项
        endpointSelect.innerHTML = '<option value="">-- 选择端点 --</option>';
        
        // 添加所有路径和方法
        const paths = openApiSpec.paths || {};
        for (const path in paths) {
            const pathItem = paths[path];
            for (const method in pathItem) {
                if (['get', 'post', 'put', 'delete', 'patch', 'options', 'head'].includes(method)) {
                    const operation = pathItem[method];
                    const summary = operation.summary || `${method.toUpperCase()} ${path}`;
                    
                    const option = document.createElement('option');
                    option.value = JSON.stringify({ path, method });
                    option.textContent = summary;
                    endpointSelect.appendChild(option);
                }
            }
        }
    }

    // 端点选择变更事件
    endpointSelect.addEventListener('change', function() {
        const value = this.value;
        if (!value) {
            endpointDetailsSection.classList.add('hidden');
            return;
        }

        const { path, method } = JSON.parse(value);
        selectedEndpoint = path;
        selectedMethod = method;
        
        const operation = openApiSpec.paths[path][method];
        
        // 设置端点标题和描述
        endpointTitle.textContent = `${method.toUpperCase()} ${path}`;
        endpointDescription.textContent = operation.description || '';
        
        // 填充参数
        populateParams(operation.parameters || []);
        
        // 清空并重置请求头
        headersContainer.innerHTML = '';
        addHeaderRow();
        
        // 设置请求体
        setupRequestBody(operation.requestBody);
        
        endpointDetailsSection.classList.remove('hidden');
    });

    // 填充参数
    function populateParams(parameters) {
        paramsContainer.innerHTML = '';
        
        if (parameters.length === 0) {
            paramsContainer.innerHTML = '<p>无参数</p>';
            return;
        }

        parameters.forEach(param => {
            const paramRow = document.createElement('div');
            paramRow.className = 'param-row';
            
            const nameLabel = document.createElement('label');
            nameLabel.textContent = `${param.name} (${param.in})`;
            if (param.required) {
                const requiredSpan = document.createElement('span');
                requiredSpan.className = 'required-field';
                requiredSpan.textContent = ' *';
                nameLabel.appendChild(requiredSpan);
            }
            
            const valueInput = document.createElement('input');
            valueInput.type = 'text';
            valueInput.className = 'param-value';
            valueInput.dataset.name = param.name;
            valueInput.dataset.in = param.in;
            valueInput.dataset.required = param.required || false;
            
            if (param.schema && param.schema.default) {
                valueInput.value = param.schema.default;
            }
            
            const paramContainer = document.createElement('div');
            paramContainer.appendChild(nameLabel);
            paramContainer.appendChild(valueInput);
            
            if (param.description) {
                const descriptionP = document.createElement('p');
                descriptionP.className = 'param-description';
                descriptionP.textContent = param.description;
                paramContainer.appendChild(descriptionP);
            }
            
            paramsContainer.appendChild(paramContainer);
        });
    }

    // 添加请求头行
    function addHeaderRow() {
        const headerRow = document.createElement('div');
        headerRow.className = 'header-row';
        
        const nameInput = document.createElement('input');
        nameInput.type = 'text';
        nameInput.className = 'header-name';
        nameInput.placeholder = '名称';
        
        const valueInput = document.createElement('input');
        valueInput.type = 'text';
        valueInput.className = 'header-value';
        valueInput.placeholder = '值';
        
        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-header';
        removeBtn.textContent = '删除';
        removeBtn.addEventListener('click', function() {
            headerRow.remove();
        });
        
        headerRow.appendChild(nameInput);
        headerRow.appendChild(valueInput);
        headerRow.appendChild(removeBtn);
        
        headersContainer.appendChild(headerRow);
    }

    // 添加请求头按钮事件
    addHeaderBtn.addEventListener('click', addHeaderRow);

    // 设置请求体
    function setupRequestBody(requestBody) {
        // 始终显示请求体部分，不再隐藏
        requestBodyTextarea.parentElement.classList.remove('hidden');
        
        if (!requestBody) {
            // 如果没有请求体定义，保留当前内容或使用默认示例
            if (!requestBodyTextarea.value.trim()) {
                requestBodyTextarea.value = '{\n  "example": "value",\n  "number": 123,\n  "boolean": true\n}';
            }
            return;
        }
        
        // 尝试获取JSON示例
        let example = null;
        
        if (requestBody.content && requestBody.content['application/json']) {
            const jsonContent = requestBody.content['application/json'];
            
            if (jsonContent.example) {
                example = jsonContent.example;
            } else if (jsonContent.examples && Object.keys(jsonContent.examples).length > 0) {
                const firstExampleKey = Object.keys(jsonContent.examples)[0];
                example = jsonContent.examples[firstExampleKey].value;
            } else if (jsonContent.schema) {
                // 尝试从schema生成示例
                example = generateExampleFromSchema(jsonContent.schema);
            }
        }
        
        if (example) {
            requestBodyTextarea.value = JSON.stringify(example, null, 2);
        }
    }

    // 从Schema生成示例
    function generateExampleFromSchema(schema) {
        if (!schema) return null;
        
        if (schema.example) return schema.example;
        
        if (schema.type === 'object') {
            const result = {};
            if (schema.properties) {
                for (const propName in schema.properties) {
                    result[propName] = generateExampleFromSchema(schema.properties[propName]);
                }
            }
            return result;
        } else if (schema.type === 'array') {
            if (schema.items) {
                return [generateExampleFromSchema(schema.items)];
            }
            return [];
        } else if (schema.type === 'string') {
            return schema.default || "string";
        } else if (schema.type === 'number' || schema.type === 'integer') {
            return schema.default || 0;
        } else if (schema.type === 'boolean') {
            return schema.default || false;
        } else if (schema.type === 'null') {
            return null;
        }
        
        return {};
    }

    // 生成命令按钮事件
    generateCommandBtn.addEventListener('click', function() {
        const commandType = document.querySelector('input[name="command-type"]:checked').value;
        
        // 调试信息
        console.log('生成命令，类型:', commandType);
        console.log('选中的端点:', selectedEndpoint);
        console.log('选中的方法:', selectedMethod);
        console.log('请求体内容:', requestBodyTextarea.value);
        
        const command = generateCommand(commandType);
        commandOutput.textContent = command;
    });

    // 复制命令按钮事件
    copyCommandBtn.addEventListener('click', function() {
        const command = commandOutput.textContent;
        if (!command) return;
        
        navigator.clipboard.writeText(command)
            .then(() => alert('命令已复制到剪贴板'))
            .catch(err => alert('复制失败: ' + err));
    });

    // 生成命令
    function generateCommand(type) {
        if (!selectedEndpoint || !selectedMethod) {
            return '';
        }
        
        // 获取基本URL
        let baseUrl = customBaseUrl;
        if (!baseUrl && openApiSpec.servers && openApiSpec.servers.length > 0) {
            baseUrl = openApiSpec.servers[0].url;
        }
        
        // 确保baseUrl末尾没有斜杠，以防止双斜杠问题
        if (baseUrl && baseUrl.endsWith('/')) {
            baseUrl = baseUrl.slice(0, -1);
        }
        
        // 处理路径参数
        let url = selectedEndpoint;
        const pathParams = Array.from(document.querySelectorAll('.param-value[data-in="path"]'));
        pathParams.forEach(param => {
            const name = param.dataset.name;
            const value = param.value;
            if (value) {
                url = url.replace(`{${name}}`, encodeURIComponent(value));
            }
        });
        
        // 处理查询参数
        const queryParams = Array.from(document.querySelectorAll('.param-value[data-in="query"]'))
            .filter(param => param.value.trim() !== '')
            .map(param => `${encodeURIComponent(param.dataset.name)}=${encodeURIComponent(param.value)}`)
            .join('&');
        
        if (queryParams) {
            url += `?${queryParams}`;
        }
        
        // 完整URL
        const fullUrl = baseUrl + url;
        
        // 获取请求头
        const headers = [];
        const headerRows = document.querySelectorAll('.header-row');
        headerRows.forEach(row => {
            const name = row.querySelector('.header-name').value.trim();
            const value = row.querySelector('.header-value').value.trim();
            if (name && value) {
                headers.push({ name, value });
            }
        });
        
        // 获取请求体
        const requestBody = requestBodyTextarea.value.trim();
        console.log('生成命令时的请求体:', requestBody);
        
        // 生成命令
        if (type === 'curl') {
            return generateCurlCommand(fullUrl, selectedMethod, headers, requestBody);
        } else if (type === 'wget') {
            return generateWgetCommand(fullUrl, selectedMethod, headers, requestBody);
        }
        
        return '';
    }

    // 生成curl命令
    function generateCurlCommand(url, method, headers, body) {
        console.log('生成curl命令:', method, url);
        console.log('请求体:', body);
        console.log('请求体是否为空:', !body);
        
        let command = `curl -X ${method.toUpperCase()} "${url}"`;
        
        // 添加请求头
        headers.forEach(header => {
            command += ` -H "${header.name}: ${header.value}"`;
        });
        
        // 添加请求体 - 对所有方法都添加请求体，如果有内容的话
        if (body) {
            console.log('添加请求体到命令');
            
            // 添加Content-Type头（如果用户没有指定）
            let hasContentType = headers.some(h => h.name.toLowerCase() === 'content-type');
            if (!hasContentType) {
                command += ` -H "Content-Type: application/json"`;
            }
            
            try {
                // 尝试解析JSON并压缩
                const jsonObj = JSON.parse(body);
                const compactJson = JSON.stringify(jsonObj);
                
                // 转义JSON字符串中的单引号，以防止命令行解析错误
                const escapedBody = compactJson.replace(/'/g, "'\\''");
                command += ` -d '${escapedBody}'`;
            } catch (e) {
                // 如果不是有效的JSON，直接使用原始内容
                const escapedBody = body.replace(/'/g, "'\\''").replace(/\n/g, ' ');
                command += ` -d '${escapedBody}'`;
            }
        }
        
        return command;
    }

    // 生成wget命令
    function generateWgetCommand(url, method, headers, body) {
        console.log('生成wget命令:', method, url);
        console.log('请求体:', body);
        
        let command = `wget --method=${method.toUpperCase()} "${url}"`;
        
        // 添加请求头
        headers.forEach(header => {
            command += ` --header="${header.name}: ${header.value}"`;
        });
        
        // 添加请求体 - 对所有方法都添加请求体，如果有内容的话
        if (body) {
            console.log('添加请求体到wget命令');
            
            // 添加Content-Type头（如果用户没有指定）
            let hasContentType = headers.some(h => h.name.toLowerCase() === 'content-type');
            if (!hasContentType) {
                command += ` --header="Content-Type: application/json"`;
            }
            
            try {
                // 尝试解析JSON并压缩
                const jsonObj = JSON.parse(body);
                const compactJson = JSON.stringify(jsonObj);
                
                // 转义JSON字符串中的单引号，以防止命令行解析错误
                const escapedBody = compactJson.replace(/'/g, "'\\''");
                command += ` --body-data='${escapedBody}'`;
            } catch (e) {
                // 如果不是有效的JSON，直接使用原始内容
                const escapedBody = body.replace(/'/g, "'\\''").replace(/\n/g, ' ');
                command += ` --body-data='${escapedBody}'`;
            }
        }
        
        // 添加输出选项
        command += ' -O -';  // 输出到标准输出
        
        return command;
    }
});