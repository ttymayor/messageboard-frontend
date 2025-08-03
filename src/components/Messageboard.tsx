import { useEffect, useState } from "react";

interface CommentProps {
  id: string;
  URL: string;
  parentID?: string;
  parent?: CommentProps;
  replies?: CommentProps[];
  userID: string;
  user: {
    id: string;
    username: string;
    avatar?: string;
    email?: string;
  };
  content: string;
  createdAt: string;
}

export default function MessageBoard() {
  return (
    <div className="container my-4 mx-auto p-4 bg-gray-100 border rounded-lg shadow-md">
      <h1 className="text-2xl font-bold mb-4">留言板</h1>
      <ShowComments />
      <AddNewComment />
    </div>
  );
}

function ShowComments() {
  const [comments, setComments] = useState<CommentProps[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    async function loadComments() {
      try {
        const response = await fetch(
          `${
            import.meta.env.VITE_API_URL
          }/comments/by-url?url=${encodeURIComponent(window.location.href)}`
        );

        if (!response.ok) {
          console.log("Failed to fetch comments:", response.statusText);
          return;
        }

        const data = (await response.json()).result;

        if (!ignore) {
          setComments(data);
        }
      } catch {
        setError("無法載入留言");
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadComments();

    return () => {
      ignore = true;
    };
  }, [comments]);

  return (
    <section className="mb-4">
      <div>
        <h2 className="text-xl font-bold mb-2">留言列表</h2>
        {loading && <p>載入中...</p>}
        {error && <p className="text-red-500">{error}</p>}
      </div>
    </section>
  );
}

function AddNewComment() {
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/comments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          content,
          url: window.location.href,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to submit comment");
      }

      const data = await response.json();
      console.log("Comment submitted:", data);
    } catch {
      setError("無法提交留言");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="mb-4">
      <form onSubmit={handleSubmit} className="mb-4">
        <textarea
          className="border border-gray-300 p-2 rounded-lg w-full"
          placeholder="輸入留言..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <button
          type="submit"
          className="mt-2 bg-blue-500 text-white p-2 rounded-lg"
          disabled={isSubmitting}
        >
          {isSubmitting ? "提交中..." : "提交留言"}
        </button>
        {error && <p className="text-red-500">{error}</p>}
      </form>
    </section>
  );
}
