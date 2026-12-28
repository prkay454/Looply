
import React, { useEffect, useState } from "react";
import { supabase } from "./supabase";
import {
  Home, Search, PlusSquare, User, Heart, MessageCircle,
  Bookmark, Share2, Music2, LogIn, X, Upload
} from "lucide-react";

export default function App() {
  const [session, setSession] = useState(null);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAuth, setShowAuth] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [mode, setMode] = useState("login");
  const [caption, setCaption] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState("home");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      loadVideos();
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => setSession(session)
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadVideos() {
    setLoading(true);
    const { data, error } = await supabase
      .from("videos")
      .select("*, profiles(username, display_name, avatar_url)")
      .order("created_at", { ascending: false });

    if (!error) setVideos(data || []);
    setLoading(false);
  }

  async function authenticate(e) {
    e.preventDefault();

    if (mode === "signup") {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { username } }
      });
      if (error) return alert(error.message);
      alert("Account created! Check your email if confirmation is required.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email, password
      });
      if (error) return alert(error.message);
    }

    setShowAuth(false);
  }

  async function uploadVideo(e) {
    e.preventDefault();
    if (!session) return setShowAuth(true);
    if (!file) return alert("Choose a video first.");

    setUploading(true);
    const extension = file.name.split(".").pop();
    const path = `${session.user.id}/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("videos")
      .upload(path, file, { contentType: file.type });

    if (uploadError) {
      alert(uploadError.message);
      setUploading(false);
      return;
    }

    const { data: publicData } = supabase.storage
      .from("videos")
      .getPublicUrl(path);

    const { error } = await supabase.from("videos").insert({
      user_id: session.user.id,
      video_url: publicData.publicUrl,
      caption
    });

    if (error) alert(error.message);
    else {
      setCaption("");
      setFile(null);
      setActiveTab("home");
      await loadVideos();
    }

    setUploading(false);
  }

  async function likeVideo(videoId) {
    if (!session) return setShowAuth(true);

    const { error } = await supabase.from("likes").insert({
      user_id: session.user.id,
      video_id: videoId
    });

    if (error && error.code !== "23505") alert(error.message);
  }

  async function saveVideo(videoId) {
    if (!session) return setShowAuth(true);

    const { error } = await supabase.from("saved_videos").insert({
      user_id: session.user.id,
      video_id: videoId
    });

    if (error && error.code !== "23505") alert(error.message);
    else alert("Saved!");
  }

  return (
    <div className="app">
      <header className="topbar">
        <h1>looply<span>.</span></h1>
        <button className="login-button" onClick={() => setShowAuth(true)}>
          {session ? "Account" : <><LogIn size={17}/> Log in</>}
        </button>
      </header>

      <main>
        {activeTab === "home" && (
          <section>
            <div className="feed-heading">
              <h2>For You</h2>
              <p>Discover what's happening</p>
            </div>

            {loading ? <p className="empty">Loading videos...</p> :
              videos.length === 0 ? (
                <div className="empty">
                  <Music2 size={40}/>
                  <h2>Your feed starts here</h2>
                  <p>Be the first to upload something!</p>
                  <button onClick={() => setActiveTab("upload")}>Upload a video</button>
                </div>
              ) : (
                <div className="feed">
                  {videos.map(video => (
                    <article className="video-card" key={video.id}>
                      <video src={video.video_url} controls loop playsInline />
                      <div className="video-info">
                        <strong>@{video.profiles?.username || "user"}</strong>
                        <p>{video.caption}</p>
                      </div>
                      <div className="video-actions">
                        <button onClick={() => likeVideo(video.id)}><Heart/></button>
                        <button onClick={() => saveVideo(video.id)}><Bookmark/></button>
                        <button onClick={() => navigator.clipboard.writeText(video.video_url)}><Share2/></button>
                      </div>
                    </article>
                  ))}
                </div>
              )
            }
          </section>
        )}

        {activeTab === "search" && (
          <section className="page">
            <h2>Discover</h2>
            <p>Find your next favorite video.</p>
            <input placeholder="Search coming soon..." disabled/>
          </section>
        )}

        {activeTab === "upload" && (
          <section className="page">
            <h2>Upload a video</h2>
            <form onSubmit={uploadVideo} className="upload-form">
              <label className="file-picker">
                <Upload size={32}/>
                <span>{file ? file.name : "Choose a video"}</span>
                <input type="file" accept="video/*" onChange={e => setFile(e.target.files[0])}/>
              </label>
              <textarea placeholder="Write a caption..." value={caption}
                onChange={e => setCaption(e.target.value)}/>
              <button disabled={uploading}>{uploading ? "Uploading..." : "Post video"}</button>
            </form>
          </section>
        )}

        {activeTab === "profile" && (
          <section className="page">
            <User size={45}/>
            <h2>{session ? session.user.email : "Your profile"}</h2>
            {session ? (
              <button onClick={() => supabase.auth.signOut()}>Log out</button>
            ) : (
              <button onClick={() => setShowAuth(true)}>Create account</button>
            )}
          </section>
        )}
      </main>

      <nav className="bottom-nav">
        <button onClick={() => setActiveTab("home")}><Home/><span>Home</span></button>
        <button onClick={() => setActiveTab("search")}><Search/><span>Discover</span></button>
        <button className="upload-nav" onClick={() => setActiveTab("upload")}><PlusSquare/><span>Upload</span></button>
        <button onClick={() => setActiveTab("profile")}><User/><span>Profile</span></button>
      </nav>

      {showAuth && (
        <div className="modal-backdrop">
          <form className="auth-modal" onSubmit={authenticate}>
            <button type="button" className="close" onClick={() => setShowAuth(false)}><X/></button>
            <h2>{mode === "login" ? "Welcome back" : "Join Looply"}</h2>
            {mode === "signup" && (
              <input placeholder="Username" value={username}
                onChange={e => setUsername(e.target.value)} required/>
            )}
            <input type="email" placeholder="Email" value={email}
              onChange={e => setEmail(e.target.value)} required/>
            <input type="password" placeholder="Password" value={password}
              onChange={e => setPassword(e.target.value)} required/>
            <button type="submit">{mode === "login" ? "Log in" : "Sign up"}</button>
            <p onClick={() => setMode(mode === "login" ? "signup" : "login")}>
              {mode === "login" ? "Need an account? Sign up" : "Already have an account? Log in"}
            </p>
          </form>
        </div>
      )}
    </div>
  );
}
