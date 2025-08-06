import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useSessionStorage } from "foxact/use-session-storage";
import useSWR from "swr";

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
  const [token, setToken] = useSessionStorage<string>("token", "", {
    raw: true,
  });
  const { comments, isLoading, error, refetch } = useCommentsSwr(
    window.location.href
  );

  return (
    <div className="container my-4 mx-auto p-4 bg-gray-100 border rounded-lg shadow-md">
      <h1 className="text-2xl font-bold mb-4">留言板</h1>
      <ShowComments comments={comments} isLoading={isLoading} error={error} />
      {token ? (
        <AddNewComment onCommentAdded={refetch} />
      ) : (
        <>
          <RegistrationForm />
          <LoginForm setToken={setToken} />
        </>
      )}
    </div>
  );
}

function RegistrationForm() {
  return (
    <form
      action=""
      onSubmit={async (e) => {
        e.preventDefault();

        const form = new FormData(e.currentTarget);
        const username = form.get("username") as string;
        const email = form.get("email") as string;
        const password = form.get("password") as string;

        const response = await fetch(
          `${import.meta.env.VITE_API_URL}/register`,
          {
            method: "POST",
            body: JSON.stringify({
              username,
              email,
              password,
            }),
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        if (!response.ok) {
          console.error("註冊失敗:", response.statusText);
          toast("註冊失敗");
          return;
        }

        toast("註冊成功");
      }}
    >
      <input name="username" type="text" placeholder="使用者名稱" />
      <input name="email" type="text" placeholder="Email" />
      <input name="password" type="password" placeholder="密碼" />
      <button className="bg-blue-500 text-white p-2 rounded-lg" type="submit">
        註冊
      </button>
    </form>
  );
}

interface LoginResult {
  message: string;
  token: string;
}

interface LoginFormProps {
  setToken: (token: string) => void;
}

function LoginForm({ setToken }: LoginFormProps) {
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();

        const form = new FormData(e.currentTarget);
        const email = form.get("email") as string;
        const password = form.get("password") as string;

        const response = await fetch(`${import.meta.env.VITE_API_URL}/login`, {
          method: "POST",
          body: JSON.stringify({
            email,
            password,
          }),
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          toast("登入失敗");
          return;
        }

        const result = (await response.json()) as LoginResult;
        const token = result.token;

        setToken(token);

        toast("登入成功");
      }}
    >
      <input name="email" type="text" placeholder="Email" />
      <input name="password" type="password" placeholder="Password" />
      <button className="bg-blue-500 text-white p-2 rounded-lg" type="submit">
        登入
      </button>
    </form>
  );
}

function useCommentsSwr(url: string) {
  const fetcher = useCallback(async (url: string) => {
    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/comments/by-url?url=${url}`
    );

    if (!response.ok) {
      toast("獲取留言失敗");
      return;
    }

    return (await response.json()).comments as CommentProps[];
  }, []);

  const {
    data: comments,
    isLoading,
    isValidating,
    error,
    mutate,
  } = useSWR(url, fetcher);

  return {
    comments,
    isLoading: isLoading || isValidating,
    error,
    refetch: () => mutate(),
  };
}

interface ShowCommentsProps {
  comments: CommentProps[] | undefined;
  isLoading: boolean;
  error: unknown;
}

function ShowComments({ comments, isLoading, error }: ShowCommentsProps) {
  return (
    <section className="mb-4">
      <div>
        <h2 className="text-xl font-bold mb-2">留言列表</h2>
        {isLoading && <p>載入中...</p>}
        {error ? <p className="text-red-500">{`${error}`}</p> : undefined}
        {comments?.map((comment) => (
          <li key={comment.id}>{comment.content}</li>
        ))}
      </div>
    </section>
  );
}

interface AddNewCommentProps {
  onCommentAdded: () => void;
}

function AddNewComment({ onCommentAdded }: AddNewCommentProps) {
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const token = sessionStorage.getItem("token");
      const response = await fetch(`${import.meta.env.VITE_API_URL}/comments`, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + token,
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

      onCommentAdded();
      toast("成功提交留言");
      setContent("");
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
