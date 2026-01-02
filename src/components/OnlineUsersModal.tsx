import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Wifi, User, Clock, Lock } from "lucide-react";
import { useOnlineUsers } from "@/hooks/useOnlineUsers";
import { useAuth } from "@/hooks/useAuth";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";

interface OnlineUsersModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const OnlineUsersModal = ({ open, onOpenChange }: OnlineUsersModalProps) => {
  const onlineUsers = useOnlineUsers();
  const { isAdmin } = useAuth();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wifi className="w-5 h-5 text-cyan-500 animate-pulse" />
            Usuários Online
            <Badge variant="secondary" className="ml-2 bg-cyan-500/20 text-cyan-500">
              {onlineUsers.length} online
            </Badge>
          </DialogTitle>
        </DialogHeader>
        
        {!isAdmin ? (
          <div className="text-center py-8 text-muted-foreground">
            <Lock className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-lg font-medium mb-1">
              {onlineUsers.length} {onlineUsers.length === 1 ? "usuário" : "usuários"} online
            </p>
            <p className="text-sm">A lista de usuários é visível apenas para administradores</p>
          </div>
        ) : onlineUsers.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <User className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>Nenhum usuário online no momento</p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Status</TableHead>
                <TableHead>Nick</TableHead>
                <TableHead>Online há</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {onlineUsers.map((user, index) => (
                <TableRow key={user.odwBk + index}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
                      <span className="text-green-500 text-sm font-medium">Online</span>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">
                    {user.odwBkNick || (
                      <span className="text-muted-foreground italic">Anônimo</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-muted-foreground text-sm">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(new Date(user.odwBkAt), {
                        addSuffix: false,
                        locale: ptBR,
                      })}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default OnlineUsersModal;
