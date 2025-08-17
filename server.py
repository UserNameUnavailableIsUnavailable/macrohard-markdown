import json
import yaml
import pathlib
import os
from urllib.parse import urljoin
from flask import Flask, send_file, redirect, request
from flask_cors import CORS
from bs4 import BeautifulSoup
import re
import argparse

SCRIPT_ROOT = pathlib.Path(__file__).parent # 脚本文件所在路径
SERVER_ROOT = SCRIPT_ROOT / "dist" # 服务器根目录
DOCUMENT_ROOT = SCRIPT_ROOT.parent / "macrohard-blog" # 文档路径
PORT = 9999

parser = argparse.ArgumentParser(description="Start the server.")
parser.add_argument("--port", type=int, default=PORT, help="Port to run the server on.")
parser.add_argument("--server-root", type=str, default=str(SERVER_ROOT), help="Root directory for the server")
parser.add_argument("--document-root", type=str, default=str(DOCUMENT_ROOT), help="Root directory for the documents.")
args = parser.parse_args()

PORT = args.port
SERVER_ROOT = pathlib.Path(args.server_root)
DOCUMENT_ROOT = pathlib.Path(args.document_root)

print(f"server root: {SERVER_ROOT}")
print(f"document root: {DOCUMENT_ROOT}")

def get_local_path(path: pathlib.PurePosixPath, current_dir: pathlib.PurePosixPath = pathlib.PurePosixPath('/'), local_root: pathlib.Path = DOCUMENT_ROOT):
    assert(current_dir.is_absolute()) # 确保当前目录是绝对路径
    if (path.is_absolute()): # 绝对路径
        parts = path.relative_to('/').parts
        return local_root / pathlib.Path(*parts)
    else:
        return get_local_path(current_dir / path)

def read_file(path: pathlib.PurePosixPath, current_dir: pathlib.PurePosixPath = pathlib.PurePosixPath('/'), local_root: pathlib.Path = DOCUMENT_ROOT):
    local_path = get_local_path(path, current_dir, local_root)
    if local_path.is_file():
        with local_path.open(mode='r', encoding='utf-8') as file:
            return file.read()
    return None

def retrieve_metadata(metadata: dict[str, str], absolute_directory: pathlib.PosixPath, local_root: pathlib.Path = DOCUMENT_ROOT):
    assert(absolute_directory.is_absolute()) # 必须是绝对路径
    while True:
        metadata_path = absolute_directory.joinpath("metadata.yml")
        raw = read_file(metadata_path, local_root=local_root)
        if raw is not None:
            mt = yaml.safe_load(raw) # 读取 metadata
            if mt: metadata = mt | metadata # 合并，若存在相同名称的元数据，则优先使用 json 中的
        parent = absolute_directory.parent # 获取上一级目录
        if (absolute_directory == parent): # 上一级目录仍是自身，说明已经到达根目录
            break
        else:
            absolute_directory = parent # 继续向上查找 metadata.yml 文件
    return metadata

def generate_json(json_path: pathlib.PurePosixPath):
    assert(json_path.is_absolute()) # /foo/bar/json
    assert(json_path.suffix == ".json") # 必须是对 json 文件的请求
    obj: dict[str, str] = {
        "@context": "https://schema.org",
        "@type": "Markdown",
        "title": "404 Not Found",
        "content": "🙂",
    } # 默认值
    markdown_paths = [json_path.with_suffix('.qmd'), json_path.with_suffix('.rmd'), json_path.with_suffix('.md')]
    markdown_path = pathlib.PurePosixPath('/')
    local_markdown_path = None
    for path in markdown_paths:
        assert(path.is_absolute()) # 确保是绝对路径
        local_markdown_path = get_local_path(path)
        markdown_path = path
        if local_markdown_path.is_file(): # 如果是 qmd 或 rmd 文件
            break
        else:
            local_markdown_path = None
    if not local_markdown_path: # 如果没有找到 markdown 文件
        return obj
    obj["title"] = "Untitled" # 默认标题
    content = read_file(markdown_path, DOCUMENT_ROOT, DOCUMENT_ROOT) # 读取 markdown 文件内容
    if content is not None:
        obj["content"] = content # 默认内容为 rmd 文件内容
        match = re.search(r'^\s*---([\s\S]*?)---\s*', content)
        if match:
            metadata_str = match[1].strip()
            content = content[match.end():].strip() # 去除元数据
            try:
                metadata = yaml.safe_load(metadata_str) or {}
                obj = obj | metadata # 合并元数据
            except yaml.YAMLError:
                pass
        obj["content"] = f"{content}"
    obj = retrieve_metadata(obj, markdown_path.parent, DOCUMENT_ROOT) # 获取元数据
    if obj.get("footer") is not None:
        path = pathlib.PurePosixPath(obj["footer"])
        obj["footer"] = read_file(path, markdown_path.parent, DOCUMENT_ROOT) # 读取 footer 内容
    
    if obj.get("csl") is not None:
        path = pathlib.PurePosixPath(obj["csl"])
        obj["csl"] = read_file(path, markdown_path.parent, DOCUMENT_ROOT) # 读取 csl 内容

    if obj.get("bibliography") is not None:
        path = pathlib.PurePosixPath(obj["bibliography"])
        obj["bibliography"] = read_file(path, markdown_path.parent, DOCUMENT_ROOT)
    return obj

app = Flask(__name__)
CORS(app)
@app.route('/')
@app.route(f'/<path:url_path>', methods=['GET'])
def handle(url_path=''):
    host = request.host_url
    requested_path = pathlib.PurePosixPath('/') / url_path
    print(f"Requested path: {requested_path}")
    assert(requested_path.is_absolute()) # 确保是绝对路径
    local_requested_path = get_local_path(requested_path, local_root=DOCUMENT_ROOT) # 获取本地请求路径
    if local_requested_path.is_dir(): # 请求的是某个路径
        redirect_path = requested_path / "index.html" # 重定向到 index.html
        return redirect(f"{redirect_path}", code=302) # 重定向到 index.html
    elif (local_requested_path.is_file()): # 文件已经存在
        return send_file(str(local_requested_path))
    elif local_requested_path.suffix == ".html": # 请求某个不存在的 html 文件
        html_template = SERVER_ROOT / "index.html"
        if html_template.is_file():
            with html_template.open(mode='r', encoding='utf-8') as file:
                content = file.read()
                soup = BeautifulSoup(content, 'html.parser')
                script = soup.new_tag("script", id="__metadata__", type="application/ld+json") # 创建 JSON 脚本标签，保存 JSON 元数据
                soup.find("head").append(script)
                metadata = generate_json(requested_path.with_suffix('.json'))
                script.string = json.dumps(metadata, ensure_ascii=False)
                title = soup.find("title")
                if title is None:
                    title = soup.new_tag("title")
                    soup.find("head").append(title)
                title.string = metadata.get("title", "Macrohard")
                return str(soup)
    # 文档目录下没有找到相应资源，在服务器目录下查找
    local_requested_path = get_local_path(requested_path, local_root=SERVER_ROOT) # 获取服务器根目录下的请求路径
    if local_requested_path.is_file():
        return send_file(str(local_requested_path))
    elif local_requested_path.suffix == ".html": # 请求不存在的 html，返回模板文件
        return send_file(str(SERVER_ROOT / "index.html"))
    return "File Not Found", 404

if __name__ == "__main__":
    app.run(port=PORT, debug=False)