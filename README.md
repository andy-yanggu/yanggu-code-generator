# 代码生成器
## 1. 项目说明
- yanggu-code-generator是一款低代码生成器，可根据自定义模板内容，快速生成代码，可实现项目的快速开发、上线，减少重复的代码编写，开发人员只需专注业务逻辑即可。
- 本项目前端页面和后端表结构大部分来自maku-generator项目。进行了部分改动，增强了一些功能，同时修复了一些bug。
- 项目是一个前后端分离的，标准的springboot单体后端和vue3+vite+ts单体前端。
- sql文件夹下存放了数据库脚本。
- template文件夹下存放了一些默认的代码模板，分为后端代码模板和前端web代码模板
- yanggu-code-generator-backend是后端springboot项目
- yanggu-code-generator-frontend是前端vue3+vite+ts项目

项目首页直接内嵌渲染本文档（Markdown），支持暗色模式与「本页目录」锚点导航：

![首页](./images/home-index.png)

## 2. 运行环境

1. JDK 21
2. MySQL
3. Vue3
4. Vite
5. NodeJs
6. pnpm



## 3. 部署说明
### 3.1 本地运行 

#### 3.1.1 后端项目

1. 创建数据库code_generator
2. 运行sql文件夹下的code_generator.sql文件，创建表和添加一些默认数据
3. 修改resource目录下的application.yaml，更新数据库驱动、URL、账号和密码。运行主启动类CodeGeneratorApplication，启动项目
4. 访问后端knife4j地址: http://localhost:8888/code-generator/doc.html#/home
#### 3.1.2 前端项目
1. npm install（下载依赖包）
2. npm run dev（开发环境）
3. npm run build（打包生成dist静态资源包）
#### 3.1.3 访问地址
前端地址: http://localhost:5000/#/gen/project

### 3.2 生产运行

- 使用maven将前端项目打包到后端target/classes的static目录下，是前端后端一体运行

- 使用`mvn clean package`命令打包生成jar包。使用`java -jar yanggu-code-generator-backend.jar`启动项目

- 在sql文件夹下，在数据库中运行sql文件，创建表和内置数据

- 在jar包同路径下新建application.yaml文件，修改数据库驱动、URL、账号和密码等其他配置

- 浏览器访问`http://localhost:8888/code-generator#/index`

- （可选项）复制到剪切板功能受限，处于安全考虑浏览器仅支持localhost或者https。想要在非localhost域名下使用复制到剪切板功能，需要给springboot配置https。使用keytool生成自签名证书，同时配置一下springboot的https

  - 运行`keytool -genkeypair -alias mydomain -keyalg RSA -keysize 2048 -validity 365 -storetype PKCS12 -keystore ./keystore.p12 -storepass changeit -dname "CN=你的IP地址, OU=Dev, O=MyOrg, L=City, ST=State, C=CN"`命令，生成keystore.p12文件

  - 生成的keystore.p12文件文件需要放在jar包同路径下

  - 在application.yaml文件中进行配置

    ```yaml
    server:  
      ssl:  # 新增SSL配置
        key-store: ./keystore.p12
        key-store-password: changeit  # 与生成证书时的密码一致
        key-store-type: PKCS12
        key-alias: mydomain
    ```

  - 访问地址需要修改成`https://你的IP地址:你的端口/你的context-path/#/`



## 4. 功能说明
### 4.1 字段类型管理
字段类型管理用于配置数据库字段类型到 Java 数据类型的映射（如 datetime→Date、varchar→String、bigint→Long），是表字段属性推导的基础。支持新增、修改、删除、分页查询，并已内置大量常见数据库类型的基础数据；数组、JSON 等复杂字段统一映射为 String。

![字段类型新增](./images/field-type-add.png)

![字段类型列表](./images/field-type-list.png)

### 4.2 基类管理

基类用于统一管理生成代码所继承的公共父类（如 BaseEntity、BaseVO），可配置基类名称、全限定类名（包名 + 类名）以及公共字段。多个基类字段使用英文逗号 "," 拼接，生成代码时会自动带入这些公共字段。

![基类列表](./images/base-class-list.png)

![基类新增](./images/base-class-add.png)

### 4.3 数据源管理

数据源管理用于配置待接入的数据库连接信息（数据库类型、URL、用户名、密码等）。项目引用某个数据源后，即可导入该库下的表结构，作为代码生成的数据来源。支持连接测试、新增、修改、删除与查询。

![数据源列表](./images/datasource-list.png)

![数据源新增](./images/datasource-add.png)

### 4.4 模板组管理

模板组是整个代码生成器的核心。它按用途分为三类：项目模板、表模板和枚举模板，统一使用 FreeMarker 模板引擎，通过渲染项目、表、字段、枚举及枚举项数据来生成前后端代码。模板组与模板是一对多关系，一个模板组下可包含多个模板文件。

- 项目模板
  - 配置项目的一次性初始化文件，如后端 pom.xml、application.yaml，前端 package.json、main.ts、App.vue、index.html 等
  - 这些文件通常只生成一份，不会重复生成
- 表模板
  - 基于数据源下的表及字段，批量生成增删改查代码
  - Java 侧如 UserController、UserService、UserMapper、UserEntity；前端侧如 user.ts、add-or-update.vue、index.vue
  - 一个项目引用一个数据源，库下有多张表，因此会执行多次
- 枚举模板
  - 基于配置的枚举与枚举项生成枚举代码
  - Java 侧如 SexTypeEnum（0-男，1-女），前端侧生成对应枚举常量
  - 一个项目可配置多个枚举，因此会执行多次

模板配置采用「文件树 + 代码编辑器」的形式，可维护模板的目录结构、路径变量与模板内容，并支持测试与保存。

![模板组列表](./images/template-group-list.png)

![模板树编辑](./images/template-tree.png)

### 4.5 枚举管理

枚举用于把一组固定的编码值（如性别 0-男、1-女）维护成可复用的数据字典，配合枚举模板即可生成前后端枚举代码。枚举归属于项目，一个项目可配置多个枚举；枚举与枚举项是一对多关系。在枚举项配置中可维护名称、编码、描述、排序以及标签预览样式。

![枚举列表](./images/enum-list.png)

![枚举项配置](./images/enum-items.png)

### 4.6 表管理

表是代码生成的核心数据来源，可在项目生成时自动导入数据源下的表，也可手动导入。通过「字段配置」，可按属性配置、查询配置、表单配置、列表配置四个维度精细控制每个字段：设置属性名称与属性类型、是否主键、自动填充、字段排序、枚举映射，以及字段作为查询条件、列表列、表单控件（输入框、下拉、复选框等）的展示方式。

![表列表](./images/table-list.png)

![字段配置](./images/table-field.png)

### 4.7 项目管理

项目是代码生成的顶层容器，统一管理其下的表与枚举，并引用数据源、配置项目模板 / 表模板 / 枚举模板。新增项目时会自动导入所引用数据源下的全部表。生成方式支持两种：ZIP 压缩包（将生成的代码打包下载到浏览器）和服务器本地（将代码文件直接写入服务器指定目录）。生成前可通过「代码预览」以文件树 + 代码的形式查看产物。

![项目列表](./images/project-list.png)

![代码预览](./images/project-preview.png)



## 5. 内置模板

在项目template文件夹下内置了一些前后端模板，可供参考。

```yaml
template
└───default
    ├───backend
    │   ├───enum
    │   ├───project
    │   │   └───common
    │   │       ├───config
    │   │       ├───domain
    │   │       │   ├───entity
    │   │       │   ├───query
    │   │       │   └───vo
    │   │       ├───exception
    │   │       ├───mapstruct
    │   │       ├───mybatis
    │   │       │   ├───config
    │   │       │   ├───mapper
    │   │       │   └───util
    │   │       ├───response
    │   │       └───validation
    │   │           ├───code
    │   │           └───group
    │   └───table
    │       ├───java
    │       └───xml
    └───frontend
        ├───enum
        ├───project
        │   ├───hooks
        │   ├───types
        │   └───utils
        └───table
            ├───api
            └───views
```

path.md文档用于说明模板的用途和路径
