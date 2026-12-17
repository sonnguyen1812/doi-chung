use actix_cors::Cors;
use actix_files::Files;
use actix_web::{App, HttpResponse, HttpServer, Responder, get, middleware, web};
use serde::Serialize;
use serde_json::{Value, json};
use std::{
    collections::HashMap,
    env,
    fs,
    path::{Path as FsPath, PathBuf},
};

#[derive(Clone, Debug, Serialize, serde::Deserialize)]
struct Chunk {
    id: String,
    repo_id: String,
    doc_id: String,
    path: String,
    commit_sha: String,
    created_at: String,
    source_type: String,
    language: String,
    title: String,
    text: String,
    line_start: usize,
    line_end: usize,
    #[serde(default)]
    is_planted: bool,
    conflict_type: Option<String>,
}

#[derive(Clone, Debug, Serialize, serde::Deserialize)]
struct SideSpec {
    path: String,
    #[serde(default)]
    quote: String,
    #[serde(default)]
    planted_text: String,
    #[serde(default)]
    chunk_ids: Vec<String>,
    #[serde(default)]
    match_patterns: Vec<String>,
}

#[derive(Clone, Debug, Serialize, serde::Deserialize)]
struct EvalItem {
    id: String,
    repo: String,
    language: String,
    kind: String,
    question: String,
    conflict_type: Option<String>,
    #[serde(default)]
    cross_language: bool,
    side_a: Option<SideSpec>,
    side_b: Option<SideSpec>,
    #[serde(default)]
    expected_patterns: Vec<String>,
    #[serde(default)]
    gold_chunk_ids: Vec<String>,
}

struct AppState {
    corpus: Vec<Chunk>,
    eval_by_id: HashMap<String, EvalItem>,
    reports: HashMap<String, Value>,
    n_per_run: usize,
}

fn repo_root() -> PathBuf {
    if let Ok(root) = env::var("DOI_CHUNG_ROOT") {
        return PathBuf::from(root);
    }
    FsPath::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .expect("server dir has parent repo root")
        .to_path_buf()
}

fn read_jsonl<T: serde::de::DeserializeOwned>(path: &FsPath) -> Result<Vec<T>, String> {
    let raw = fs::read_to_string(path).map_err(|e| format!("read {}: {e}", path.display()))?;
    raw.lines()
        .filter(|line| !line.trim().is_empty())
        .map(|line| serde_json::from_str::<T>(line).map_err(|e| format!("parse {}: {e}", path.display())))
        .collect()
}

fn load_state() -> Result<AppState, String> {
    let root = repo_root();
    let corpus: Vec<Chunk> = read_jsonl(&root.join("data").join("corpus.jsonl"))?;
    let eval: Vec<EvalItem> = read_jsonl(&root.join("data").join("eval_questions.jsonl"))?;
    let eval_by_id = eval.iter().cloned().map(|i| (i.id.clone(), i)).collect();
    let n_per_run = eval.len();

    let mut report_map = HashMap::new();
    for (name, rel) in [
        ("official", "reports/p0_baseline_runs.json"),
        ("clean_clone", "reports/clean_clone_baseline_runs.json"),
        ("pilot", "reports/p0_baseline_pilot_temp02.json"),
    ] {
        let path = root.join(rel);
        if path.exists() {
            let raw = fs::read_to_string(&path).map_err(|e| format!("read {}: {e}", path.display()))?;
            let value: Value = serde_json::from_str(&raw).map_err(|e| format!("parse {}: {e}", path.display()))?;
            report_map.insert(name.to_string(), value);
        }
    }
    if report_map.is_empty() {
        return Err("no baseline reports found under reports/".to_string());
    }

    Ok(AppState { corpus, eval_by_id, reports: report_map, n_per_run })
}

fn build_overview(state: &AppState, name: &str) -> Result<Value, String> {
    let report = state.reports.get(name).ok_or_else(|| format!("unknown report: {name}"))?;
    let qrs = report
        .get("question_results")
        .and_then(|v| v.as_array())
        .ok_or_else(|| "report missing question_results".to_string())?;

    let mut order: Vec<String> = Vec::new();
    let mut grouped: HashMap<String, Vec<Value>> = HashMap::new();
    for (idx, row) in qrs.iter().enumerate() {
        let id = row.get("id").and_then(|v| v.as_str()).unwrap_or_default().to_string();
        if id.is_empty() {
            continue;
        }
        if !grouped.contains_key(&id) {
            order.push(id.clone());
        }
        let run_index = if state.n_per_run > 0 { idx / state.n_per_run + 1 } else { 1 };
        let mut run_obj = row.clone();
        if let Some(obj) = run_obj.as_object_mut() {
            obj.insert("run".to_string(), json!(run_index));
        }
        grouped.entry(id).or_default().push(run_obj);
    }

    let mut questions = Vec::with_capacity(order.len());
    for id in order {
        let eval = state.eval_by_id.get(&id);
        let runs = grouped.remove(&id).unwrap_or_default();
        let first = runs.first().cloned().unwrap_or(Value::Null);
        let question = json!({
            "id": id,
            "repo": first.get("repo").cloned().unwrap_or(Value::Null),
            "language": first.get("language").cloned().unwrap_or(Value::Null),
            "kind": first.get("kind").cloned().unwrap_or(Value::Null),
            "question": first.get("question").cloned().unwrap_or(Value::Null),
            "conflict_type": first.get("conflict_type").cloned().unwrap_or(Value::Null),
            "cross_language": first.get("cross_language").cloned().unwrap_or(Value::Bool(false)),
            "side_a": eval.and_then(|e| e.side_a.clone()),
            "side_b": eval.and_then(|e| e.side_b.clone()),
            "expected_patterns": eval.map(|e| e.expected_patterns.clone()).unwrap_or_default(),
            "gold_chunk_ids": eval.map(|e| e.gold_chunk_ids.clone()).unwrap_or_default(),
            "runs": runs,
        });
        questions.push(question);
    }

    let preferred = ["official", "clean_clone", "pilot"];
    let mut ordered_keys: Vec<&String> = preferred
        .iter()
        .filter_map(|key| state.reports.get_key_value(*key).map(|(k, _)| k))
        .collect();
    let mut extra_keys: Vec<&String> = state
        .reports
        .keys()
        .filter(|key| !preferred.contains(&key.as_str()))
        .collect();
    extra_keys.sort();
    ordered_keys.extend(extra_keys);

    let available: Vec<Value> = ordered_keys
        .into_iter()
        .map(|key| {
            let value = &state.reports[key];
            json!({
                "key": key,
                "label": match key.as_str() {
                    "official" => "Official baseline",
                    "clean_clone" => "Clean clone",
                    "pilot" => "Pilot (temp 0.2)",
                    other => other,
                },
                "temperature": value.pointer("/meta/temperature").cloned().unwrap_or(Value::Null),
                "runs": value.pointer("/meta/runs").cloned().unwrap_or(Value::Null),
                "model_versions": value.pointer("/meta/model_versions").cloned().unwrap_or(Value::Null),
                "regraded": value.get("regraded").cloned().unwrap_or(Value::Bool(false)),
            })
        })
        .collect();

    Ok(json!({
        "name": name,
        "meta": report.get("meta").cloned().unwrap_or(Value::Null),
        "summary": report.get("summary").cloned().unwrap_or(Value::Null),
        "runs": report.get("runs").cloned().unwrap_or(Value::Null),
        "breakdowns": report.get("breakdowns").cloned().unwrap_or(Value::Null),
        "questions": questions,
        "corpus": state.corpus,
        "available_reports": available,
    }))
}

#[get("/api/health")]
async fn health() -> impl Responder {
    HttpResponse::Ok().json(json!({ "status": "ok", "service": "doi-chung-server" }))
}

#[get("/api/reports")]
async fn reports_index(state: web::Data<AppState>) -> impl Responder {
    let mut keys: Vec<String> = state.reports.keys().cloned().collect();
    keys.sort();
    HttpResponse::Ok().json(json!({ "reports": keys }))
}

#[get("/api/report/{name}")]
async fn report_by_name(
    state: web::Data<AppState>,
    path: web::Path<String>,
) -> impl Responder {
    let name = path.into_inner();
    match build_overview(&state, &name) {
        Ok(value) => HttpResponse::Ok().json(value),
        Err(err) => HttpResponse::NotFound().json(json!({ "error": err })),
    }
}

#[get("/api")]
async fn api_root() -> impl Responder {
    HttpResponse::Ok().json(json!({ "service": "doi-chung-server", "reports": "/api/reports" }))
}

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    env_logger::init_from_env(env_logger::Env::default().default_filter_or("info"));
    let root = repo_root();
    let state = load_state().expect("load DOI Chung data");
    let web_out = root.join("web").join("out");
    if !web_out.exists() {
        log::warn!("web/out not found at {}; build web with `bun run build` first", web_out.display());
    }
    let bind = env::var("BIND").unwrap_or_else(|_| "127.0.0.1:8080".to_string());
    log::info!("doi-chung-server (Actix Web) listening on http://{bind}");
    let state_data = web::Data::new(state);

    HttpServer::new(move || {
        let cors = Cors::permissive();
        App::new()
            .app_data(state_data.clone())
            .wrap(cors)
            .wrap(middleware::Logger::default())
            .service(health)
            .service(reports_index)
            .service(report_by_name)
            .service(api_root)
            .service(Files::new("/", web_out.clone()).index_file("index.html"))
    })
    .bind(&bind)?
    .run()
    .await
}

#[cfg(test)]
mod tests {
    use super::*;
    use actix_web::http::StatusCode;
    use std::collections::HashSet;

    #[test]
    fn loads_official_overview() {
        let state = load_state().expect("load state");
        assert_eq!(state.n_per_run, 40);
        assert_eq!(state.corpus.len(), 2035);
        let overview = build_overview(&state, "official").expect("overview");
        let questions = overview["questions"].as_array().expect("questions array");
        assert_eq!(questions.len(), 40);
        assert!(overview["summary"]["conflict_masking_rate"]["mean"].is_number());
        let ids: HashSet<&str> = questions.iter().filter_map(|q| q["id"].as_str()).collect();
        assert_eq!(ids.len(), 40);
    }

    #[actix_web::test]
    async fn health_and_report_routes_work() {
        let state = load_state().expect("load state");
        let app = actix_web::test::init_service(
            App::new()
                .app_data(web::Data::new(state))
                .service(health)
                .service(reports_index)
                .service(report_by_name),
        )
        .await;

        let req = actix_web::test::TestRequest::get().uri("/api/health").to_request();
        let resp = actix_web::test::call_service(&app, req).await;
        assert_eq!(resp.status(), StatusCode::OK);

        let req = actix_web::test::TestRequest::get().uri("/api/report/official").to_request();
        let resp = actix_web::test::call_service(&app, req).await;
        assert_eq!(resp.status(), StatusCode::OK);

        let req = actix_web::test::TestRequest::get().uri("/api/report/nope").to_request();
        let resp = actix_web::test::call_service(&app, req).await;
        assert_eq!(resp.status(), StatusCode::NOT_FOUND);
    }
}
