import json
import yaml
import pathlib
import os
from urllib.parse import urljoin
from flask import Flask, send_file, redirect, request, logging
from flask_cors import CORS
from bs4 import BeautifulSoup
import re
import argparse

SCRIPT_ROOT = pathlib.Path(__file__).parent
ServerRoot = SCRIPT_ROOT # 服务器根目录
DocumentRoot = SCRIPT_ROOT # 文档根目录
Port = 8080

parser = argparse.ArgumentParser(description="Start the server.")
parser.add_argument("--server-root", type=str, default=str(ServerRoot), help="Root directory for the server")
parser.add_argument("--document-root", type=str, default=str(DocumentRoot), help="Root directory for the documents.")
parser.add_argument("--port", type=int, default=Port, help="Port to run the server on.")
args = parser.parse_args()

ServerRoot = pathlib.Path(args.server_root)
ServerRoot = ServerRoot if ServerRoot.is_absolute() else SCRIPT_ROOT / ServerRoot
DocumentRoot = pathlib.Path(args.document_root)
DocumentRoot = DocumentRoot if DocumentRoot.is_absolute() else SCRIPT_ROOT / DocumentRoot
Port = args.port

print(f"server root: {ServerRoot}")
print(f"document root: {DocumentRoot}")
print(f"port: {Port}")

# SVG 图标：错误
ERROR_SVG = r'''<svg t="1764670951359" class="icon" viewBox="0 0 1024 1024" version="1.1" xmlns="http://www.w3.org/2000/svg" p-id="14536" width="200" height="200" style="fill: var(--text-color);"><path d="M96.711111 1024C96.711111 682.666667 96.711111 341.333333 96.711111 0c214.91358 0 431.091358 0 646.004938 0 0 34.133333 0 68.266667 0 102.4-32.869136 0-64.474074 0-99.871605 0 0 64.474074 0 126.419753 0 188.365432 64.474074 0 189.62963 0 189.62963 0L832.474074 202.271605c0 0 61.945679 0 94.814815 0 0 275.595062 0 546.133333 0 821.728395C647.901235 1024 372.306173 1024 96.711111 1024zM197.846914 102.4C197.846914 383.051852 197.846914 657.382716 197.846914 931.71358c213.649383 0 423.506173 0 632.098765 0 0-180.780247 0-356.503704 0-541.076543-98.607407 0-194.68642 0-295.822222 0 0-102.4 0-195.950617 0-289.501235C420.345679 102.4 311.624691 102.4 197.846914 102.4z" p-id="14537"></path><path d="M324.266667 251.575309c31.604938 0 60.681481 0 91.022222 0 0 48.039506 0 93.550617 0 140.325926-31.604938 0-59.417284 0-91.022222 0C324.266667 345.125926 324.266667 302.14321 324.266667 251.575309z" p-id="14538"></path><path d="M743.980247 102.4l99.871605 0 0 99.871605-99.871605 0 0-99.871605Z" p-id="14539"></path><path d="M415.288889 613.135802l193.422222 0 0 104.928395-193.422222 0 0-104.928395Z" p-id="14540"></path><path d="M317.945679 718.064198l97.34321 0 0 97.34321-97.34321 0 0-97.34321Z" p-id="14541"></path><path d="M608.711111 718.064198l97.34321 0 0 97.34321-97.34321 0 0-97.34321Z" p-id="14542"></path></svg>'''

def map_to_document_path(path: pathlib.PurePosixPath) -> pathlib.Path | None:
    '''
    映射请求路径到本地文档路径，优先映射到 DocumentRoot，其次映射到 ServerRoot
    Args:
    path (pathlib.PurePosixPath): 请求路径，不论形式上是否以 / 开头，均视作从 DocumentRoot 起始的路径
    例如：/posts/hello.html 映射到 DocumentRoot/posts/hello.html
    '''
    if path.is_absolute(): path = path.relative_to('/')
    parts = path.parts
    map = DocumentRoot / pathlib.Path(*parts)
    if map.exists():
        return map
    return None # 未找到映射路径

def map_to_server_path(path: pathlib.PurePosixPath) -> pathlib.Path | None:
    '''
    映射请求路径到服务器根目录路径
    Args:
    path (pathlib.PurePosixPath): 请求路径，不论形式上是否以 / 开头，均视作从 ServerRoot 起始的路径
    例如：/assets/style.css 映射到 ServerRoot/assets/style.css
    '''
    # 移除开头的 /
    if path.is_absolute(): path = path.relative_to('/')
    parts = path.parts
    map = ServerRoot / pathlib.Path(*parts)
    if map.exists():
        return map
    return None # 未找到映射路径

def find_markdown_source(path: pathlib.Path) -> pathlib.Path | None:
    assert(path.suffix == '.html')
    # .qmd, .rmd, .md 其中之一必须存在
    qmd_path = path.with_suffix('.qmd')
    if qmd_path.is_file(): return qmd_path
    rmd_path = path.with_suffix('.rmd')
    if rmd_path.is_file(): return rmd_path
    md_path = path.with_suffix('.md')
    if md_path.is_file(): return md_path
    return None

href_fields = ["href", "footer", "csl", "bibliography", "logo", "homepage", "favicon", "back"]
def hook_href(obj, prefix):
    # dict
    if isinstance(obj, dict):
        for key in obj:
            val = obj.get(key)
            if key in href_fields and isinstance(val, str):
                if val.startswith('/'): continue # 以 / 开头的绝对路径
                if re.match(r'^[a-zA-Z]+:', val): continue # 以 协议：开头的绝对 URL
                absolute_href = f"{prefix}/{val}"
                obj[key] = absolute_href
            elif isinstance(val, list) or isinstance(val, dict):
                hook_href(val, prefix)
    # list
    elif isinstance(obj, list):
        for item in obj:
            if isinstance(item, dict) or isinstance(item, list):
                hook_href(item, prefix)
    else:
        return
        
            
    if isinstance(obj, list):
        for item in obj:
            if isinstance(item, dict):
                hook_href(item, prefix)
        return
    if isinstance(obj, dict):
        for key in obj:
            if key in href_fields:
                val = obj.get(key)
                if isinstance(val, str):
                    # 以下情况跳过：
                    if val.startswith('/'): continue # 以 / 开头的绝对路径
                    if re.match(r'^[a-zA-Z]+:', val): continue # 以 协议：开头的绝对 URL
                    absolute_href = f"{prefix}/{val}"
                    obj[key] = absolute_href
                elif isinstance(val, list) or isinstance(val, dict):
                    hook_href(val, prefix)

def resolve_metadata(mt: dict, path: pathlib.Path) -> dict:
    '''
    解析 Markdown 源文件的元数据
    Args:
    mt (dict): 初始元数据字典
    path (pathlib.Path): 元数据解析的起始本地目录路径
    '''
    prefix = pathlib.PurePosixPath('/', *path.relative_to(DocumentRoot).parts)
    hook_href(mt, prefix) # 将 href 相对路径处理成相对于 yml 文件的绝对路径
    while True:
        mt_path = path / "metadata.yml"
        prefix = pathlib.PurePosixPath('/', *path.relative_to(DocumentRoot).parts)
        if mt_path.is_file():
            with mt_path.open(mode='r', encoding='utf-8') as file:
                data = yaml.load(file, Loader=yaml.FullLoader)
                if isinstance(data, dict):
                    hook_href(data, prefix) # 将 href 相对路径处理成相对于 yml 文件的绝对路径
                    mt = data | mt # 目录越具体，优先级越高
        if path == DocumentRoot: break
        else: path = path.parent
    return mt

inline_href_fields = ["footer", "csl", "bibliography"]
def inline_href(mt: dict):
    '''
    将元数据中 href 字段指向的文件内容内联到元数据中，链接必须已经修正为绝对路径
    mt (dict): 元数据字典
    '''
    for key in inline_href_fields:
        if isinstance(mt.get(key), str):
            href = mt[key]
            href = pathlib.PurePosixPath(href)
            local_path = map_to_document_path(href)
            # 优先在文档目录中查找
            if not local_path or not local_path.is_file():
                local_path = map_to_server_path(href)
            # 其次在服务器目录中查找
            if not local_path or not local_path.is_file():
                mt[key] = f"{mt[key]} not found!"
                continue
            # 将文件内容内联到元数据中
            with local_path.open(mode='r', encoding='utf-8') as file:
                mt[key] = file.read()

def make_metadata(path: pathlib.Path) -> dict:
    '''
    为请求的 HTML 生成元数据
    Args:
    path (pathlib.Path): 请求的 HTML 文件路径
    '''
    mt = {
        "@context": "https://schema.org",
        "@type": "Markdown",
    }
    content = ""
    source_path = find_markdown_source(path)
    if source_path:
        mt["title"] = "Untitled" # 默认标题
        mt["content"] = "" # 默认内容
        with source_path.open(mode='r', encoding='utf-8') as file:
            content = file.read()
        # 提取元数据
        match = re.search(r'^\s*---([\s\S]*?)---\s*', content)
        if match:
            mt_str = match[1].strip()
            content = content[match.end():].strip() # 去掉元数据部分
            try:
                data = yaml.load(mt_str, Loader=yaml.FullLoader)
                if isinstance(data, dict):
                    mt = mt | data # 合并元数据
            except yaml.YAMLError:
                pass
        mt["content"] = content
    else:
        mt["title"] = "404 Not Found"
        mt["content"] = ERROR_SVG
    mt = resolve_metadata(mt, path.parent) # 合并目录元数据
    inline_href(mt) # 内联 href 指向的内容
    return mt
server = Flask(__name__)
CORS(server)
@server.route('/')
@server.route('/<path:path>', methods=['GET'])
def handle(path=""):
    path = f"/{path}"
    request_path = pathlib.PurePosixPath(path) # 资源请求的路径
    # 先在文档目录中查找文件
    local_path = map_to_document_path(request_path)
    if local_path: # 找到了对应的本地文件
        if local_path.is_file(): # 普通文件
            return send_file(str(local_path))
        elif local_path.is_dir(): # 对目录发起请求，重定向到该目录下的 index.html
            index_path = pathlib.PurePosixPath('/') / request_path / 'index.html'
            return redirect(str(index_path), code=302)
        else: # 非常规文件
            return "Access Denied", 403
    # 在文档目录中未找到指定文件，但请求的文件类型为 html，返回模板
    if request_path.suffix == ".html":
        with (ServerRoot / "index.html").open(mode='r', encoding='utf-8') as file:
            return file.read(), 200, {'Content-Type': 'text/html; charset=utf-8'}
    # 未在文档目录中找到指定文件，但请求的文件后缀为 .html.metadata，尝试生成元数据
    elif request_path.name.endswith('.html.metadata'):
        metadata_path = DocumentRoot / request_path
        html_path = metadata_path.with_suffix('') # 去掉 .metadata 后缀
        mt = make_metadata(html_path)
        return json.dumps(mt, ensure_ascii=False), 200, {'Content-Type': 'application/ld+json; charset=utf-8'}
    # 在服务器根目录中查找文件
    local_path = map_to_server_path(request_path)
    if not local_path:
        return "404 Not Found", 404
    elif local_path.is_file():
        return send_file(str(local_path))
    elif local_path.is_dir():
        index_path = pathlib.PurePosixPath('/') / request_path / 'index.html'
        return redirect(str(index_path), code=302)
    else: return "Access Denied", 403

if __name__ == "__main__":
    server.run(port=Port, debug=True)