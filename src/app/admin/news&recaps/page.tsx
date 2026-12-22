"use client";

import { useEffect, useState } from "react";
import NewsCard from "../components/NewsCard";
import ListPage, { CreateCard } from "../components/ListPage";
import { supabase } from "@/lib/supabaseClient";

type NewsItem = {
  id: string;
  title: string;
  thumbnail_url: string;
  created_at: string;
  status: "draft" | "published";
  published_at: string | null;
};

export default function NewsPage() {

  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {

    const fetchNews = async () => {

      setLoading(true);

      const { data, error } = await supabase
        .from("news_recaps")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.error(error);
        setError("Couldn't load news & recaps. Please refresh the page.");
        setLoading(false);
        return;
      }

      setNews(data || []);
      setLoading(false);
    };

    fetchNews();

  }, []);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  return (
    <ListPage
      title="All News & Recaps"
      loading={loading}
      loadingText="Loading news & recaps…"
      error={error}
      emptyText={news.length === 0 && "No news or recaps yet. Use “Create New Blog” to write the first one."}
    >

        {news.map(item => (
          <NewsCard
            key={item.id}
            item={{
              id: item.id,
              title: item.title,
              // Published posts show their publish date, drafts when they were started
              date: item.status === "published" && item.published_at
                ? formatDate(item.published_at)
                : `Started ${formatDate(item.created_at)}`,
              status: item.status,
              image: item.thumbnail_url
            }}
          />
        ))}

        <CreateCard href="/admin/news&recaps/new" label="Create New Blog" />

    </ListPage>
  );
}
